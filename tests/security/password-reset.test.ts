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

describe("SÉCURITÉ & AUTH : Mot de passe oublié et Réinitialisation (/auth/forgot-password & /auth/reset-password)", () => {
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

  describe("Validation formulaire (auth.validation.ts)", () => {
    it("PWD-VAL-01 : validateForgotPassword rejette un e-mail vide ou invalide et accepte un e-mail valide", async () => {
      const { validateForgotPassword, hasFieldErrors } = await import(
        "@/features/auth/auth.validation"
      )

      const emptyErrors = validateForgotPassword({ email: "   " })
      expect(hasFieldErrors(emptyErrors)).toBe(true)
      expect(emptyErrors.email).toBeDefined()

      const invalidErrors = validateForgotPassword({ email: "pas-un-email" })
      expect(hasFieldErrors(invalidErrors)).toBe(true)
      expect(invalidErrors.email).toBeDefined()

      const validErrors = validateForgotPassword({ email: "aminata@example.com" })
      expect(hasFieldErrors(validErrors)).toBe(false)
    })

    it("PWD-VAL-02 : validateResetPassword impose 8 à 128 caractères et la correspondance de confirmation", async () => {
      const { validateResetPassword, hasFieldErrors } = await import(
        "@/features/auth/auth.validation"
      )

      // Vide
      expect(
        validateResetPassword({ newPassword: "", confirmPassword: "" }).newPassword,
      ).toBeDefined()

      // 7 caractères (trop court)
      expect(
        validateResetPassword({
          newPassword: "a".repeat(7),
          confirmPassword: "a".repeat(7),
        }).newPassword,
      ).toContain("8")

      // 8 caractères (borne inférieure valide)
      expect(
        hasFieldErrors(
          validateResetPassword({
            newPassword: "a".repeat(8),
            confirmPassword: "a".repeat(8),
          }),
        ),
      ).toBe(false)

      // 128 caractères (borne supérieure valide)
      expect(
        hasFieldErrors(
          validateResetPassword({
            newPassword: "a".repeat(128),
            confirmPassword: "a".repeat(128),
          }),
        ),
      ).toBe(false)

      // 129 caractères (trop long)
      expect(
        validateResetPassword({
          newPassword: "a".repeat(129),
          confirmPassword: "a".repeat(129),
        }).newPassword,
      ).toContain("128")

      // Confirmation différente
      const mismatch = validateResetPassword({
        newPassword: "MotDePasseValide123",
        confirmPassword: "AutreMotDePasse123",
      })
      expect(mismatch.newPassword).toBeUndefined()
      expect(mismatch.confirmPassword).toBeDefined()
    })
  })

  describe("API POST /api/v1/auth/forgot-password", () => {
    it("FORGOT-01 : envoie { email } trimmé avec credentials: 'include' et tolère un corps JSON ou vide", async () => {
      const { forgotPassword } = await import("@/features/auth/auth.api")

      // Cas A : 200 OK avec corps vide
      const emptyFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => {
          throw new SyntaxError("Unexpected end of JSON input")
        },
      } as unknown as Response)
      globalThis.fetch = emptyFetch

      const msgEmpty = await forgotPassword("  aminata@example.com  ")
      expect(msgEmpty).toBe("Si un compte existe, un e-mail a été envoyé.")
      expect(emptyFetch).toHaveBeenCalledWith(
        "https://api.yeyebook.com/api/v1/auth/forgot-password",
        expect.objectContaining({
          method: "POST",
          credentials: "include",
          body: JSON.stringify({ email: "aminata@example.com" }),
        }),
      )

      // Cas B : 200 OK avec message backend
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({
          success: true,
          message: "Si un compte existe, un e-mail a été envoyé.",
        }),
      } as unknown as Response)

      const msgJson = await forgotPassword("aminata@example.com")
      expect(msgJson).toBe("Si un compte existe, un e-mail a été envoyé.")
    })

    it("FORGOT-02 : sur HTTP 429, rejette une ApiError avec 'Réessayez plus tard' et préserve Retry-After", async () => {
      const { forgotPassword } = await import("@/features/auth/auth.api")
      const { ApiError } = await import("@/lib/api-errors")

      const headers = new Headers()
      headers.set("Retry-After", "120")

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers,
        json: async () => ({
          code: "TOO_MANY_REQUESTS",
          message: "Rate limit exceeded",
        }),
      } as unknown as Response)

      let caught: unknown
      try {
        await forgotPassword("aminata@example.com")
      } catch (err) {
        caught = err
      }

      expect(caught).toBeInstanceOf(ApiError)
      const apiErr = caught as InstanceType<typeof ApiError>
      expect(apiErr.status).toBe(429)
      expect(apiErr.retryAfter).toBe(120)
      expect(apiErr.message).toContain("Réessayez plus tard")
    })

    it("FORGOT-03 : ne déclenche jamais /auth/refresh même en cas de 401 inattendu", async () => {
      const { forgotPassword } = await import("@/features/auth/auth.api")

      const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers(),
        json: async () => ({ detail: "Non autorisé" }),
      } as unknown as Response)
      globalThis.fetch = fetchMock

      await expect(forgotPassword("aminata@example.com")).rejects.toThrow()
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(fetchMock).not.toHaveBeenCalledWith(
        expect.stringContaining("/auth/refresh"),
        expect.anything(),
      )
    })
  })

  describe("API POST /api/v1/auth/reset-password", () => {
    it("RESET-01 : envoie { token, new_password }, résout sur 200 OK et purge le cache auth local (tous appareils déconnectés)", async () => {
      const {
        resetPassword,
        AUTH_USER_STORAGE_KEY,
        USER_PHONE_STORAGE_KEY,
      } = await import("@/features/auth/auth.api")

      localStorage.setItem(
        AUTH_USER_STORAGE_KEY,
        JSON.stringify({ id: "u-1", name: "Aminata", email: "aminata@example.com" }),
      )
      localStorage.setItem(USER_PHONE_STORAGE_KEY, "+22890000000")

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({
          success: true,
          message: "Mot de passe réinitialisé avec succès.",
        }),
      } as unknown as Response)
      globalThis.fetch = fetchMock

      const result = await resetPassword({
        token: "  tok_abc123  ",
        new_password: "NouveauMotDePasse#2026",
      })

      expect(result.success).toBe(true)
      expect(result.message).toBe("Mot de passe réinitialisé avec succès.")
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.yeyebook.com/api/v1/auth/reset-password",
        expect.objectContaining({
          method: "POST",
          credentials: "include",
          body: JSON.stringify({
            token: "tok_abc123",
            new_password: "NouveauMotDePasse#2026",
          }),
        }),
      )
      expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
      expect(localStorage.getItem(USER_PHONE_STORAGE_KEY)).toBeNull()
    })

    it("RESET-02 : tolère un 200 OK avec corps vide sur /auth/reset-password", async () => {
      const { resetPassword } = await import("@/features/auth/auth.api")

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => {
          throw new SyntaxError("Unexpected end of JSON input")
        },
      } as unknown as Response)

      const result = await resetPassword({
        token: "tok_valid",
        new_password: "NouveauMotDePasse#2026",
      })

      expect(result.success).toBe(true)
      expect(result.message.length).toBeGreaterThan(0)
    })

    it("RESET-03 : sur HTTP 400 INVALID_RESET_TOKEN (format plat ou FastAPI detail), rejette ApiError(INVALID_RESET_TOKEN)", async () => {
      const { resetPassword } = await import("@/features/auth/auth.api")
      const { ApiError } = await import("@/lib/api-errors")

      // Format standard YéYéBook { success: false, code, message }
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => ({
          success: false,
          code: "INVALID_RESET_TOKEN",
          message: "Ce lien de réinitialisation est expiré ou a déjà été utilisé.",
        }),
      } as unknown as Response)

      let caughtFlat: unknown
      try {
        await resetPassword({ token: "expired_tok", new_password: "NouveauMotDePasse#2026" })
      } catch (err) {
        caughtFlat = err
      }

      expect(caughtFlat).toBeInstanceOf(ApiError)
      expect((caughtFlat as InstanceType<typeof ApiError>).status).toBe(400)
      expect((caughtFlat as InstanceType<typeof ApiError>).code).toBe("INVALID_RESET_TOKEN")

      // Format FastAPI { detail: { code, message } }
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: async () => ({
          detail: {
            code: "INVALID_RESET_TOKEN",
            message: "Lien expiré.",
          },
        }),
      } as unknown as Response)

      let caughtNested: unknown
      try {
        await resetPassword({ token: "used_tok", new_password: "NouveauMotDePasse#2026" })
      } catch (err) {
        caughtNested = err
      }

      expect(caughtNested).toBeInstanceOf(ApiError)
      expect((caughtNested as InstanceType<typeof ApiError>).status).toBe(400)
      expect((caughtNested as InstanceType<typeof ApiError>).code).toBe("INVALID_RESET_TOKEN")
      expect((caughtNested as InstanceType<typeof ApiError>).message).toBe("Lien expiré.")
    })

    it("RESET-04 : sur HTTP 429, rejette une ApiError avec 'Réessayez plus tard'", async () => {
      const { resetPassword } = await import("@/features/auth/auth.api")
      const { ApiError } = await import("@/lib/api-errors")

      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers: new Headers({ "Retry-After": "60" }),
        json: async () => ({ detail: "Too many requests" }),
      } as unknown as Response)

      let caught: unknown
      try {
        await resetPassword({ token: "tok_123", new_password: "NouveauMotDePasse#2026" })
      } catch (err) {
        caught = err
      }

      expect(caught).toBeInstanceOf(ApiError)
      expect((caught as InstanceType<typeof ApiError>).status).toBe(429)
      expect((caught as InstanceType<typeof ApiError>).retryAfter).toBe(60)
      expect((caught as InstanceType<typeof ApiError>).message).toContain("Réessayez plus tard")
    })

    it("RESET-05 : ne déclenche jamais /auth/refresh sur 401 et respecte les en-têtes ngrok conditionnels", async () => {
      const { resetPassword } = await import("@/features/auth/auth.api")

      const fetch401 = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: new Headers(),
        json: async () => ({ detail: "Unauthorized" }),
      } as unknown as Response)
      globalThis.fetch = fetch401

      await expect(
        resetPassword({ token: "tok", new_password: "NouveauMotDePasse#2026" }),
      ).rejects.toThrow()
      expect(fetch401).toHaveBeenCalledTimes(1)
      expect(fetch401).not.toHaveBeenCalledWith(
        expect.stringContaining("/auth/refresh"),
        expect.anything(),
      )
      const [, prodInit] = fetch401.mock.calls[0]
      expect(prodInit.headers["ngrok-skip-browser-warning"]).toBeUndefined()

      // Tunnel ngrok
      vi.resetModules()
      process.env.NEXT_PUBLIC_API_BASE_URL = "https://demo.ngrok-free.dev"
      const ngrokAuth = await import("@/features/auth/auth.api")
      const ngrokFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ success: true }),
      } as unknown as Response)
      globalThis.fetch = ngrokFetch

      await ngrokAuth.resetPassword({
        token: "tok",
        new_password: "NouveauMotDePasse#2026",
      })
      const [ngrokUrl, ngrokInit] = ngrokFetch.mock.calls[0]
      expect(ngrokUrl).toBe("https://demo.ngrok-free.dev/api/v1/auth/reset-password")
      expect(ngrokInit.headers["ngrok-skip-browser-warning"]).toBe("true")
    })
  })
})
