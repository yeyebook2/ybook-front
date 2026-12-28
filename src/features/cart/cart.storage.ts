import type { CartItem } from "./types"

export const CART_STORAGE_KEY = "yeyebook-cart"
export const USER_CART_STORAGE_PREFIX = "yeyebook-cart-user-"
export const MAX_CART_QUANTITY = 1

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false
  const item = value as Partial<CartItem>
  return typeof item.bookId === "string" && item.bookId.trim().length > 0
}

function readCartKey(storageKey: string): CartItem[] {
  if (typeof localStorage === "undefined") return []
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // Ensure every digital e-book is strictly quantity: 1
    return parsed.filter(isCartItem).map((item) => ({
      ...item,
      quantity: MAX_CART_QUANTITY,
    }))
  } catch {
    return []
  }
}

function writeCartKey(storageKey: string, items: CartItem[]): void {
  if (typeof localStorage === "undefined") return
  try {
    const sanitized = items.map((item) => ({
      ...item,
      quantity: MAX_CART_QUANTITY,
    }))
    localStorage.setItem(storageKey, JSON.stringify(sanitized))
  } catch {
    // Le panier reste utilisable en mémoire si le stockage est indisponible.
  }
}

export function getUserCartStorageKey(userId: string): string {
  return `${USER_CART_STORAGE_PREFIX}${userId}`
}

/**
 * Charge le panier invité (visiteur non connecté).
 */
export function loadCart(): CartItem[] {
  return readCartKey(CART_STORAGE_KEY)
}

/**
 * Persiste le panier invité (visiteur non connecté).
 */
export function saveCart(items: CartItem[]): void {
  writeCartKey(CART_STORAGE_KEY, items)
}

/**
 * Charge la copie locale du panier d'un compte authentifié (isolée du panier invité).
 */
export function loadUserCart(userId: string): CartItem[] {
  if (!userId.trim()) return []
  return readCartKey(getUserCartStorageKey(userId))
}

/**
 * Persiste le panier d'un compte authentifié dans une clé dédiée (sans jamais toucher au panier invité).
 */
export function saveUserCart(userId: string, items: CartItem[]): void {
  if (!userId.trim()) return
  writeCartKey(getUserCartStorageKey(userId), items)
}

/**
 * Supprime le panier invité du stockage local.
 */
export function clearGuestCart(): void {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.removeItem(CART_STORAGE_KEY)
  } catch {}
}

/**
 * Supprime toutes les clés de panier liées à des comptes utilisateurs.
 */
export function clearAllUserCarts(): void {
  if (typeof localStorage === "undefined") return
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(USER_CART_STORAGE_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key)
    }
  } catch {}
}

/**
 * Vide intégralement tout panier local (compte(s) + invité) afin qu'aucune
 * donnée d'un compte précédent ne subsiste après déconnexion sur un appareil partagé.
 */
export function clearAllCartStorage(): void {
  clearGuestCart()
  clearAllUserCarts()
}

/**
 * Fusionne deux listes d'articles sans doublon (quantité strictement 1)
 * en excluant les livres déjà possédés dans la bibliothèque.
 */
export function mergeUniqueCartItems(
  primary: CartItem[],
  secondary: CartItem[],
  ownedIds?: Set<string>,
): CartItem[] {
  const seen = new Set<string>()
  const merged: CartItem[] = []
  for (const item of [...primary, ...secondary]) {
    if (!item.bookId || seen.has(item.bookId)) continue
    if (ownedIds?.has(item.bookId)) continue
    seen.add(item.bookId)
    merged.push({ ...item, quantity: MAX_CART_QUANTITY })
  }
  return merged
}
