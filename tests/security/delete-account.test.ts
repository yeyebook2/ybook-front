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

describe("SÉCURITÉ : Suppression de compte lecteur (DELETE /api/v1/auth/me) & rôle admin", () => {
  const originalFetch = globalThis.fetch
  const originalEnv = process.env
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage
  const originalWindow = (globalThis as { window?: unknown }).window

  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_BASE_URL: "https://api.yeyebook.africa",
    }

    const storage = new MemoryStorage()
    const eventTarget = new EventTarget()
    ;(globalThis as { localStorage: Storage }).localStorage = storage
    ;(globalThis as { window: unknown }).window = {
      location: { origin: "https://www.yeyebook.africa" },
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

  it("DELETE-ME-01 : envoie DELETE /api/v1/auth/me avec { password, confirmation: 'SUPPRIMER' }, credentials: 'include' et vide le cache local sur 200 OK", async () => {
    const {
      deleteAccount,
      AUTH_USER_STORAGE_KEY,
      USER_PHONE_STORAGE_KEY,
      DELETE_ACCOUNT_SUCCESS_MESSAGE,
    } = await import("@/features/auth/auth.api")

    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u-1", name: "Kofi", email: "kofi@example.com", role: "user" }),
    )
    localStorage.setItem(USER_PHONE_STORAGE_KEY, "+22890000000")

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ success: true }),
    } as unknown as Response)
    globalThis.fetch = fetchMock

    const res = await deleteAccount({
      password: "MonSuperPassword123!",
      confirmation: "SUPPRIMER",
    })

    expect(res).toEqual({
      success: true,
      message: DELETE_ACCOUNT_SUCCESS_MESSAGE,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.yeyebook.africa/api/v1/auth/me",
      expect.objectContaining({
        method: "DELETE",
        credentials: "include",
        body: JSON.stringify({
          password: "MonSuperPassword123!",
          confirmation: "SUPPRIMER",
        }),
      }),
    )
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(USER_PHONE_STORAGE_KEY)).toBeNull()
  })

  it("DELETE-ME-02 : accepte aussi un 200 OK sans corps JSON et retourne le message standard", async () => {
    const { deleteAccount, DELETE_ACCOUNT_SUCCESS_MESSAGE } = await import(
      "@/features/auth/auth.api"
    )

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => {
        throw new SyntaxError("Unexpected end of JSON input")
      },
    } as unknown as Response)

    const res = await deleteAccount({
      password: "MonSuperPassword123!",
      confirmation: "SUPPRIMER",
    })

    expect(res.success).toBe(true)
    expect(res.message).toBe(DELETE_ACCOUNT_SUCCESS_MESSAGE)
  })

  it("DELETE-ME-03 : mappe 400 INVALID_PASSWORD vers 'Mot de passe incorrect.' sans vider le cache local", async () => {
    const { deleteAccount, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    const cached = JSON.stringify({ id: "u-1", name: "Kofi", email: "kofi@example.com" })
    localStorage.setItem(AUTH_USER_STORAGE_KEY, cached)

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Headers(),
      json: async () => ({ detail: { code: "INVALID_PASSWORD", message: "Wrong password" } }),
    } as unknown as Response)

    let caught: unknown
    try {
      await deleteAccount({ password: "bad", confirmation: "SUPPRIMER" })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).code).toBe("INVALID_PASSWORD")
    expect((caught as InstanceType<typeof ApiError>).message).toBe("Mot de passe incorrect.")
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBe(cached)
  })

  it("DELETE-ME-04 : mappe 400 CONFIRMATION_REQUIRED vers 'Tapez SUPPRIMER pour confirmer.' sans vider le cache local", async () => {
    const { deleteAccount, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    const cached = JSON.stringify({ id: "u-1", name: "Kofi", email: "kofi@example.com" })
    localStorage.setItem(AUTH_USER_STORAGE_KEY, cached)

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Headers(),
      json: async () => ({ code: "CONFIRMATION_REQUIRED", detail: "Confirmation required" }),
    } as unknown as Response)

    let caught: unknown
    try {
      await deleteAccount({ password: "pass", confirmation: "supprimer" })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).code).toBe("CONFIRMATION_REQUIRED")
    expect((caught as InstanceType<typeof ApiError>).message).toBe(
      "Tapez SUPPRIMER pour confirmer.",
    )
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBe(cached)
  })

  it("DELETE-ME-05 : mappe 403 ADMIN_CANNOT_DELETE sans vider le cache local", async () => {
    const { deleteAccount, AUTH_USER_STORAGE_KEY } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    const cached = JSON.stringify({ id: "a-1", name: "Admin", email: "admin@yeyebook.africa", role: "admin" })
    localStorage.setItem(AUTH_USER_STORAGE_KEY, cached)

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers(),
      json: async () => ({ detail: { code: "ADMIN_CANNOT_DELETE", message: "Forbidden" } }),
    } as unknown as Response)

    let caught: unknown
    try {
      await deleteAccount({ password: "pass", confirmation: "SUPPRIMER" })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).code).toBe("ADMIN_CANNOT_DELETE")
    expect((caught as InstanceType<typeof ApiError>).status).toBe(403)
    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBe(cached)
  })

  it("DELETE-ME-06 : mappe 429 vers 'Trop de demandes. Réessayez plus tard.' avec retryAfter", async () => {
    const { deleteAccount } = await import("@/features/auth/auth.api")
    const { ApiError } = await import("@/lib/api-errors")

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: new Headers({ "Retry-After": "120" }),
      json: async () => ({ detail: "Too many requests" }),
    } as unknown as Response)

    let caught: unknown
    try {
      await deleteAccount({ password: "pass", confirmation: "SUPPRIMER" })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).status).toBe(429)
    expect((caught as InstanceType<typeof ApiError>).retryAfter).toBe(120)
    expect((caught as InstanceType<typeof ApiError>).message).toBe(
      "Trop de demandes. Réessayez plus tard.",
    )
  })

  it("DELETE-ME-07 : isAdminUser détecte correctement les rôles admin et exclut les lecteurs", async () => {
    const { isAdminUser } = await import("@/features/auth/auth.api")

    expect(isAdminUser(null)).toBe(false)
    expect(isAdminUser(undefined)).toBe(false)
    expect(isAdminUser({ id: "1", name: "Lecteur", email: "a@b.c", role: "user" })).toBe(false)
    expect(isAdminUser({ id: "2", name: "Auteur", email: "a@b.c", role: "author" })).toBe(false)
    expect(isAdminUser({ id: "3", name: "Admin", email: "a@b.c", role: "admin" })).toBe(true)
    expect(isAdminUser({ id: "4", name: "Super", email: "a@b.c", role: "super_admin" })).toBe(true)
    expect(isAdminUser({ id: "5", name: "Mod", email: "a@b.c", role: "moderator" })).toBe(true)
    expect(isAdminUser({ id: "6", name: "Flag", email: "a@b.c", is_admin: true })).toBe(true)
  })
})
