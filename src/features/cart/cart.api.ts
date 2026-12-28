import { apiClient } from "@/lib/api-client"
import { ApiError } from "@/lib/api-errors"
import { MAX_CART_QUANTITY } from "./cart.storage"
import type { CartItem } from "./types"

type RawCartItem = {
  id?: string | number
  book_id?: string | number
  bookId?: string | number
  title?: string
  author?: string | { name?: string }
  author_name?: string
  price?: number | string
  unit_price?: number | string
  cover?: string
  cover_url?: string
  slug?: string
  book?: {
    id?: string | number
    title?: string
    author?: string | { name?: string }
    author_name?: string
    price?: number | string
    price_fcfa?: number | string
    cover?: string
    cover_url?: string
    slug?: string
  }
}

type RawCartResponse =
  | RawCartItem[]
  | {
      items?: RawCartItem[]
      data?: RawCartItem[] | { items?: RawCartItem[] }
      cart?: { items?: RawCartItem[] }
    }

function isUnsupportedCartStatus(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.status === 404 || err.status === 405 || err.status === 501)
  )
}

function resolveAuthor(raw: RawCartItem): string | undefined {
  const source = raw.book?.author ?? raw.author
  if (typeof source === "string" && source.trim()) return source.trim()
  if (source && typeof source === "object" && source.name?.trim()) {
    return source.name.trim()
  }
  return raw.book?.author_name ?? raw.author_name ?? undefined
}

function normalizeCartItem(raw: RawCartItem): CartItem | null {
  const rawBookId = raw.book_id ?? raw.bookId ?? raw.book?.id ?? raw.id
  if (rawBookId === undefined || rawBookId === null) return null
  const bookId = String(rawBookId).trim()
  if (!bookId) return null

  const rawPrice =
    raw.book?.price ?? raw.book?.price_fcfa ?? raw.price ?? raw.unit_price
  const parsedPrice =
    rawPrice !== undefined && rawPrice !== null ? Number(rawPrice) : undefined

  return {
    bookId,
    quantity: MAX_CART_QUANTITY,
    title: raw.book?.title ?? raw.title,
    author: resolveAuthor(raw),
    price:
      parsedPrice !== undefined && Number.isFinite(parsedPrice)
        ? parsedPrice
        : undefined,
    cover: raw.book?.cover_url ?? raw.book?.cover ?? raw.cover_url ?? raw.cover,
    slug: raw.book?.slug ?? raw.slug,
  }
}

function extractRawItems(payload: RawCartResponse | null): RawCartItem[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload.items)) return payload.items
  if (payload.cart && Array.isArray(payload.cart.items)) return payload.cart.items
  if (Array.isArray(payload.data)) return payload.data
  if (
    payload.data &&
    typeof payload.data === "object" &&
    Array.isArray(payload.data.items)
  ) {
    return payload.data.items
  }
  return []
}

/**
 * Recharge le panier du compte connecté depuis GET /api/v1/cart.
 * Si l'endpoint panier n'est pas disponible (404/405/501), retourne
 * { supported: false, items: [] } afin de permettre un repli propre.
 */
export async function getCartApi(): Promise<{
  supported: boolean
  items: CartItem[]
}> {
  try {
    const payload = await apiClient<RawCartResponse | null>("/cart", {
      method: "GET",
      headers: { "Cache-Control": "no-cache" },
      fallbackErrorMessage: "Impossible de charger votre panier.",
    })
    const seen = new Set<string>()
    const items: CartItem[] = []
    for (const raw of extractRawItems(payload)) {
      const normalized = normalizeCartItem(raw)
      if (!normalized || seen.has(normalized.bookId)) continue
      seen.add(normalized.bookId)
      items.push(normalized)
    }
    return { supported: true, items }
  } catch (err: unknown) {
    if (isUnsupportedCartStatus(err)) {
      return { supported: false, items: [] }
    }
    throw err
  }
}

export async function addCartItemApi(bookId: string): Promise<boolean> {
  try {
    await apiClient<unknown>("/cart/items", {
      method: "POST",
      body: JSON.stringify({ book_id: bookId, quantity: MAX_CART_QUANTITY }),
      fallbackErrorMessage: "Impossible d'ajouter ce livre au panier.",
    })
    return true
  } catch (err: unknown) {
    if (isUnsupportedCartStatus(err)) return false
    console.warn("[YéYéBook Cart API] Synchronisation ajout panier:", err)
    return false
  }
}

export async function removeCartItemApi(bookId: string): Promise<boolean> {
  try {
    await apiClient<unknown>(`/cart/items/${encodeURIComponent(bookId)}`, {
      method: "DELETE",
      fallbackErrorMessage: "Impossible de retirer ce livre du panier.",
    })
    return true
  } catch (err: unknown) {
    if (isUnsupportedCartStatus(err)) return false
    console.warn("[YéYéBook Cart API] Synchronisation suppression panier:", err)
    return false
  }
}

export async function clearCartApi(): Promise<boolean> {
  try {
    await apiClient<unknown>("/cart", {
      method: "DELETE",
      fallbackErrorMessage: "Impossible de vider votre panier.",
    })
    return true
  } catch (err: unknown) {
    if (isUnsupportedCartStatus(err)) return false
    console.warn("[YéYéBook Cart API] Synchronisation vidage panier:", err)
    return false
  }
}
