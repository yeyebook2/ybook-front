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

describe("SÉCURITÉ & ISOLATION : Panier invité vs compte, déconnexion sur appareil partagé & API panier", () => {
  const originalFetch = globalThis.fetch
  const originalEnv = process.env
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage
  const originalSessionStorage = (globalThis as { sessionStorage?: Storage }).sessionStorage
  const originalWindow = (globalThis as { window?: unknown }).window

  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_BASE_URL: "https://api.yeyebook.africa",
    }

    const ls = new MemoryStorage()
    const ss = new MemoryStorage()
    const eventTarget = new EventTarget()
    ;(globalThis as { localStorage: Storage }).localStorage = ls
    ;(globalThis as { sessionStorage: Storage }).sessionStorage = ss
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
    if (originalSessionStorage === undefined) {
      delete (globalThis as { sessionStorage?: Storage }).sessionStorage
    } else {
      ;(globalThis as { sessionStorage: Storage }).sessionStorage = originalSessionStorage
    }
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window
    } else {
      ;(globalThis as { window: unknown }).window = originalWindow
    }
  })

  it("CART-ISO-01 : le panier d'un compte connecté est isolé du panier invité et n'y écrit jamais", async () => {
    const {
      loadCart,
      saveCart,
      loadUserCart,
      saveUserCart,
      CART_STORAGE_KEY,
      getUserCartStorageKey,
    } = await import("@/features/cart/cart.storage")

    saveCart([{ bookId: "guest-book", quantity: 1, title: "Livre Invité" }])
    saveUserCart("user-1", [
      { bookId: "acct-book-1", quantity: 1, title: "Livre Compte 1" },
      { bookId: "acct-book-2", quantity: 1, title: "Livre Compte 2" },
    ])

    expect(loadCart()).toHaveLength(1)
    expect(loadCart()[0].bookId).toBe("guest-book")
    expect(loadUserCart("user-1")).toHaveLength(2)
    expect(loadUserCart("user-2")).toEqual([])
    expect(localStorage.getItem(CART_STORAGE_KEY)).toContain("guest-book")
    expect(localStorage.getItem(CART_STORAGE_KEY)).not.toContain("acct-book-1")
    expect(localStorage.getItem(getUserCartStorageKey("user-1"))).toContain("acct-book-1")
  })

  it("CART-ISO-02 : logout et logoutAll vident le panier, le profil, la bibliothèque, la progression et les reçus de session", async () => {
    const {
      logout,
      logoutAll,
      AUTH_USER_STORAGE_KEY,
      USER_PHONE_STORAGE_KEY,
    } = await import("@/features/auth/auth.api")
    const {
      loadCart,
      loadUserCart,
      saveCart,
      saveUserCart,
      CART_STORAGE_KEY,
    } = await import("@/features/cart/cart.storage")

    const seedAccountCaches = () => {
      localStorage.setItem(
        AUTH_USER_STORAGE_KEY,
        JSON.stringify({ id: "u-1", name: "Aminata", email: "aminata@example.com" }),
      )
      localStorage.setItem(USER_PHONE_STORAGE_KEY, "+22890000000")
      saveUserCart("u-1", [
        { bookId: "b-1", quantity: 1, title: "Livre 1" },
        { bookId: "b-2", quantity: 1, title: "Livre 2" },
      ])
      saveCart([{ bookId: "stale-guest", quantity: 1 }])
      localStorage.setItem("yeyebook-reading-progress-u-1", JSON.stringify({ "b-1": 42 }))
      localStorage.setItem("ybook-library-refresh-needed", "true")
      localStorage.setItem("yeyebook-library-view-mode", "list")
      sessionStorage.setItem("ybook_tx_verified_999", "paid")
    }

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ success: true }),
    } as unknown as Response)

    // 1. Déconnexion simple
    seedAccountCaches()
    await logout()

    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(USER_PHONE_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(CART_STORAGE_KEY)).toBeNull()
    expect(loadCart()).toEqual([])
    expect(loadUserCart("u-1")).toEqual([])
    expect(localStorage.getItem("yeyebook-reading-progress-u-1")).toBeNull()
    expect(localStorage.getItem("ybook-library-refresh-needed")).toBeNull()
    expect(localStorage.getItem("yeyebook-library-view-mode")).toBeNull()
    expect(sessionStorage.getItem("ybook_tx_verified_999")).toBeNull()

    // 2. Déconnexion de tous les appareils
    seedAccountCaches()
    await logoutAll()

    expect(localStorage.getItem(AUTH_USER_STORAGE_KEY)).toBeNull()
    expect(loadCart()).toEqual([])
    expect(loadUserCart("u-1")).toEqual([])
    expect(localStorage.getItem("yeyebook-reading-progress-u-1")).toBeNull()
    expect(sessionStorage.getItem("ybook_tx_verified_999")).toBeNull()
  })

  it("CART-ISO-03 : un visiteur anonyme qui recharge la page conserve son panier invité si /auth/me répond 401", async () => {
    const { clearLocalAuthCache } = await import("@/features/auth/auth.api")
    const { loadCart, saveCart, loadUserCart, saveUserCart } = await import(
      "@/features/cart/cart.storage"
    )

    saveCart([{ bookId: "guest-1", quantity: 1, title: "Livre invité" }])
    saveUserCart("old-user", [{ bookId: "old-1", quantity: 1 }])

    clearLocalAuthCache({ preserveGuestCart: true })

    expect(loadCart()).toHaveLength(1)
    expect(loadCart()[0].bookId).toBe("guest-1")
    expect(loadUserCart("old-user")).toEqual([])
  })

  it("CART-ISO-04 : getCartApi recharge le panier depuis GET /api/v1/cart (credentials: include) et gère un repli propre sur 404", async () => {
    const { getCartApi, addCartItemApi, removeCartItemApi, clearCartApi } =
      await import("@/features/cart/cart.api")

    // Cas 1 : API panier active
    const fetchOk = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({
        items: [
          {
            book_id: "bk-10",
            quantity: 3,
            book: {
              id: "bk-10",
              title: "Le Baobab",
              author: { name: "Auteur Test" },
              price: 2500,
              cover_url: "https://cdn.yeyebook.africa/b.jpg",
              slug: "le-baobab",
            },
          },
        ],
      }),
    } as unknown as Response)
    globalThis.fetch = fetchOk

    const loaded = await getCartApi()
    expect(loaded.supported).toBe(true)
    expect(loaded.items).toEqual([
      {
        bookId: "bk-10",
        quantity: 1,
        title: "Le Baobab",
        author: "Auteur Test",
        price: 2500,
        cover: "https://cdn.yeyebook.africa/b.jpg",
        slug: "le-baobab",
      },
    ])
    expect(fetchOk).toHaveBeenCalledWith(
      "https://api.yeyebook.africa/api/v1/cart",
      expect.objectContaining({ method: "GET", credentials: "include" }),
    )

    // Vérifier que clearCartApi appelle bien DELETE /api/v1/cart (et non /cart/clear)
    const clearFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ items: [] }),
    } as unknown as Response)
    globalThis.fetch = clearFetch
    expect(await clearCartApi()).toBe(true)
    expect(clearFetch).toHaveBeenCalledWith(
      "https://api.yeyebook.africa/api/v1/cart",
      expect.objectContaining({ method: "DELETE", credentials: "include" }),
    )

    // Cas 2 : API panier pas encore déployée (404)
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers(),
      json: async () => ({ detail: "Not Found" }),
    } as unknown as Response)

    const fallback = await getCartApi()
    expect(fallback).toEqual({ supported: false, items: [] })
    expect(await addCartItemApi("bk-10")).toBe(false)
    expect(await removeCartItemApi("bk-10")).toBe(false)
    expect(await clearCartApi()).toBe(false)
  })

  it("CART-ISO-05 : mergeUniqueCartItems fusionne sans doublon et exclut les livres déjà possédés", async () => {
    const { mergeUniqueCartItems } = await import("@/features/cart/cart.storage")

    const merged = mergeUniqueCartItems(
      [{ bookId: "b-1", quantity: 1, title: "Serveur 1" }],
      [
        { bookId: "b-1", quantity: 1, title: "Doublon" },
        { bookId: "b-2", quantity: 5, title: "Invité 2" },
        { bookId: "b-owned", quantity: 1, title: "Déjà acheté" },
      ],
      new Set(["b-owned"]),
    )

    expect(merged).toEqual([
      { bookId: "b-1", quantity: 1, title: "Serveur 1" },
      { bookId: "b-2", quantity: 1, title: "Invité 2" },
    ])
  })
})
