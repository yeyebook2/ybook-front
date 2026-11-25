import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

class MemoryStorage implements Storage {
  private store = new Map<string, string>()

  get length(): number {
    return this.store.size
  }

  clear(): void {
    this.store.clear()
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value))
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null
  }
}

describe("SÉCURITÉ : Déconnexion de tous les appareils (POST /api/v1/auth/logout-all)", () => {
  const originalFetch = globalThis.fetch
  const originalEnv = process.env
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage
  const originalWindow = (globalThis as { window?: unknown }).window

  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_BASE_URL: "https://api.yeyebook.com",
    }

    const storage = new MemoryStorage()
    const eventTarget = new EventTarget()
    ;(globalThis as { localStorage: Storage }).localStorage = storage
    ;(globalThis as { window: unknown }).window = {
      location: { origin: "https://yeyebook.com" },
      addEventListener: eventTarget.addEventListener.bind(eventTarget),
      removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
      dispatchEvent: eventTarget.dispatchEvent.bind(eventTarget),
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    process.env = originalEnv
    if (originalLocalStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage
    } else {
      ;(globalThis as { localStorage: Storage }).localStorage = originalLocalStorage
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window
    } else {
      ;(globalThis as { window: unknown }).window = originalWindow
    }
  })

  it("LOGOUT-ALL-01 : envoie POST /api/v1/auth/logout-all avec credentials: 'include', sans body, et réussit sur response.ok (corps vide ou JSON)", async () => {
    const { logoutAll } = await import("@/features/auth/auth.api")

    // Cas A : 200 OK avec corps vide (response.json() échoue)
    const emptyBodyFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => {
        throw new SyntaxError("Unexpected end of JSON input")
      },
    } as unknown as Response)
    globalThis.fetch = emptyBodyFetch

    await expect(logoutAll()).resolves.toBeUndefined()
    expect(emptyBodyFetch).toHaveBeenCalledTimes(1)
    expect(emptyBodyFetch).toHaveBeenCalledWith(
      "https://api.yeyebook.com/api/v1/auth/logout-all",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      }),
    )
    const [, initEmpty] = emptyBodyFetch.mock.calls[0]
    expect(initEmpty.body).toBeUndefined()

    // Cas B : 200 OK avec JSON vide {}
    const jsonBodyFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({}),
    } as unknown as Response)
    globalThis.fetch = jsonBodyFetch

    await expect(logoutAll()).resolves.toBeUndefined()
    expect(jsonBodyFetch).toHaveBeenCalledTimes(1)
    const [, initJson] = jsonBodyFetch.mock.calls[0]
    expect(initJson.body).toBeUndefined()
  })

  it("LOGOUT-ALL-02 : supprime yeyebook-auth-user et ybook-user-phone après un 200 OK", async () => {
    const { logoutAll, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")

    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u-1", name: "Aminata", email: "aminata@example.com" }),
    )
    localStorage.setItem("ybook-user-phone", "+22890000000")

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({}),
    } as unknown as Response)

    await logoutAll()

    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem("ybook-user-phone")).toBeNull()
  })

  it("LOGOUT-ALL-03 : sur erreur 500 ou réseau, rejette ApiError et préserve le cache utilisateur local", async () => {
    const { logoutAll, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    const cachedUser = JSON.stringify({
      id: "u-1",
      name: "Aminata",
      email: "aminata@example.com",
    })
    localStorage.setItem(AUTH_USER_STORAGE_KEY, cachedUser)
    localStorage.setItem("ybook-user-phone", "+22890000000")

    // Erreur serveur 500
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers(),
      json: async () => ({ detail: "Erreur interne du serveur" }),
    } as unknown as Response)

    await expect(logoutAll()).rejects.toBeInstanceOf(ApiError)
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBe(cachedUser)
    expect(localStorage.getItem("ybook-user-phone")).toBe("+22890000000")

    // Erreur réseau (hors ligne)
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))

    await expect(logoutAll()).rejects.toBeInstanceOf(ApiError)
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBe(cachedUser)
    expect(localStorage.getItem("ybook-user-phone")).toBe("+22890000000")
  })

  it("LOGOUT-ALL-04 : sur 401 initial, rafraîchit la session via /auth/refresh puis rejoue /auth/logout-all avec succès", async () => {
    const { logoutAll, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")

    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u-1", name: "Aminata", email: "aminata@example.com" }),
    )
    localStorage.setItem("ybook-user-phone", "+22890000000")

    let logoutAllAttempts = 0
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith("/api/v1/auth/logout-all")) {
        logoutAllAttempts++
        if (logoutAllAttempts === 1) {
          return {
            ok: false,
            status: 401,
            headers: new Headers(),
            json: async () => ({ detail: "Access token expiré" }),
          } as unknown as Response
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({}),
        } as unknown as Response
      }

      if (url.endsWith("/api/v1/auth/refresh")) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({ success: true }),
        } as unknown as Response
      }

      return { ok: true, status: 200, json: async () => ({}) } as unknown as Response
    })
    globalThis.fetch = fetchMock

    await expect(logoutAll()).resolves.toBeUndefined()

    expect(logoutAllAttempts).toBe(2)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://api.yeyebook.com/api/v1/auth/refresh",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    )
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem("ybook-user-phone")).toBeNull()
  })

  it("LOGOUT-ALL-05 : non-régression — POST /api/v1/auth/logout en 401 ne déclenche jamais /auth/refresh", async () => {
    const { apiClient } = await import("@/lib/api-client")

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers(),
      json: async () => ({ detail: "Session déjà expirée" }),
    } as unknown as Response)
    globalThis.fetch = fetchMock

    await expect(apiClient("/auth/logout", { method: "POST" })).rejects.toThrow()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining("/auth/refresh"),
      expect.anything(),
    )
  })

  it("LOGOUT-ALL-06 : si /auth/logout-all et /auth/refresh renvoient 401, nettoie le cache, émet session-expired et rejette ApiError(401)", async () => {
    const {
      logoutAll,
      AUTH_USER_STORAGE_KEY,
      SESSION_EXPIRED_EVENT,
    } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u-1", name: "Aminata", email: "aminata@example.com" }),
    )
    localStorage.setItem("ybook-user-phone", "+22890000000")

    const sessionExpiredSpy = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, sessionExpiredSpy)

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers(),
      json: async () => ({ detail: "Session révoquée" }),
    } as unknown as Response)
    globalThis.fetch = fetchMock

    let caughtError: unknown
    try {
      await logoutAll()
    } catch (err) {
      caughtError = err
    }

    expect(caughtError).toBeInstanceOf(ApiError)
    expect((caughtError as InstanceType<typeof ApiError>).status).toBe(401)
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem("ybook-user-phone")).toBeNull()
    expect(sessionExpiredSpy).toHaveBeenCalled()
  })

  it("LOGOUT-ALL-07 : n'ajoute ngrok-skip-browser-warning que sur un tunnel ngrok", async () => {
    // Cas 1 : domaine de production
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.yeyebook.com"
    const prodAuth = await import("@/features/auth/auth.api")
    const prodFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({}),
    } as unknown as Response)
    globalThis.fetch = prodFetch

    await prodAuth.logoutAll()
    const [, prodInit] = prodFetch.mock.calls[0]
    expect(prodInit.headers["ngrok-skip-browser-warning"]).toBeUndefined()

    // Cas 2 : tunnel ngrok
    vi.resetModules()
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://demo.ngrok-free.dev"
    const ngrokAuth = await import("@/features/auth/auth.api")
    const ngrokFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({}),
    } as unknown as Response)
    globalThis.fetch = ngrokFetch

    await ngrokAuth.logoutAll()
    const [ngrokUrl, ngrokInit] = ngrokFetch.mock.calls[0]
    expect(ngrokUrl).toBe("https://demo.ngrok-free.dev/api/v1/auth/logout-all")
    expect(ngrokInit.headers["ngrok-skip-browser-warning"]).toBe("true")
  })
})
