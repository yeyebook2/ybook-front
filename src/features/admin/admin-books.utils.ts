import type { Book } from "@/features/catalog/types"
import type {
  AdminBook,
  AdminBookInput,
  AdminCategory,
  ToggleBookPublishResponse,
} from "./types"

export const ADMIN_PREVIEW_EPUB_MISSING_MESSAGE =
  "Aucun fichier ePub n'est rattaché à ce livre."

export const PUBLISH_CONFIRM_MESSAGE =
  "Publier ce livre ? Il sera visible et achetable par tous."

export const UNPUBLISH_CONFIRM_MESSAGE = "Retirer ce livre du catalogue ?"

export type BookSaveMeta = {
  isEdit: boolean
  epubReplaced: boolean
}

/**
 * Détermine si un livre admin est actuellement publié en donnant la priorité
 * au champ `status` renvoyé par l'API (pour éviter qu'un brouillon soit
 * interprété à tort comme publié).
 */
export function isAdminBookPublished(book: {
  status?: string | null
  published?: boolean | null
}): boolean {
  if (typeof book.status === "string" && book.status.trim().length > 0) {
    return book.status.trim().toLowerCase() === "published"
  }
  return book.published === true
}

/**
 * Retourne le statut cible lors d'un clic sur le badge Brouillon / Publié.
 */
export function getNextPublishStatus(book: {
  status?: string | null
  published?: boolean | null
}): "published" | "draft" {
  return isAdminBookPublished(book) ? "draft" : "published"
}

export function getPublishToggleConfirmation(
  targetStatus: "published" | "draft",
): string {
  return targetStatus === "published"
    ? PUBLISH_CONFIRM_MESSAGE
    : UNPUBLISH_CONFIRM_MESSAGE
}

/**
 * Extrait le statut effectif renvoyé par PATCH /api/v1/admin/books/{id}/status.
 */
export function resolveReturnedPublishStatus(
  response: ToggleBookPublishResponse | null | undefined,
  fallbackStatus: "published" | "draft",
): "published" | "draft" {
  const directStatus = response?.status ?? response?.book?.status
  if (directStatus === "published" || directStatus === "draft") {
    return directStatus
  }
  if (typeof response?.published === "boolean") {
    return response.published ? "published" : "draft"
  }
  if (typeof response?.book?.published === "boolean") {
    return response.book.published ? "published" : "draft"
  }
  return fallbackStatus
}

export function getPublishResultMessage(
  title: string,
  returnedStatus: "published" | "draft",
): string {
  const safeTitle = title.trim() || "Titre"
  return returnedStatus === "published"
    ? `« ${safeTitle} » est maintenant publié.`
    : `« ${safeTitle} » passé en brouillon.`
}

/**
 * Vérifie si un livre dispose déjà d'un fichier ePub rattaché côté backend.
 */
export function hasBookEpubFile(
  book?: {
    has_file?: boolean | null
    file_url?: string | null
    epub_filename?: string | null
  } | null,
): boolean {
  if (!book) return false
  return Boolean(
    book.has_file === true ||
      (typeof book.file_url === "string" && book.file_url.trim().length > 0) ||
      (typeof book.epub_filename === "string" &&
        book.epub_filename.trim().length > 0),
  )
}

/**
 * Convertit un livre de la liste admin en objet Book complet pour l'éditeur
 * ou l'aperçu lecteur, en conservant strictement has_file, file_url,
 * epub_filename, status, language, etc.
 */
export function adminBookToEditorBook(book: AdminBook | Book): Book {
  const published = isAdminBookPublished(book)
  const status: "published" | "draft" | "archived" =
    book.status === "published" ||
    book.status === "draft" ||
    book.status === "archived"
      ? book.status
      : published
        ? "published"
        : "draft"

  return {
    id: book.id,
    slug: book.slug,
    title: book.title,
    subtitle: book.subtitle,
    author: book.author,
    category: book.category,
    price: book.price,
    pages: book.pages ?? 0,
    year: book.year,
    rating: book.rating ?? 0,
    reviews: book.reviews ?? 0,
    cover: book.cover ?? "",
    description: book.description ?? "",
    language: book.language ?? "fr",
    status,
    published,
    has_file: hasBookEpubFile(book),
    file_url: book.file_url,
    epub_filename: book.epub_filename,
    file_size: book.file_size,
    chapters: "chapters" in book && Array.isArray(book.chapters) ? book.chapters : [],
  }
}

/**
 * Construit le payload JSON envoyé à POST /admin/books ou PUT /admin/books/{id}.
 * En mode édition, si l'ePub n'a pas été remplacé, `file_url` et `epub_filename`
 * sont volontairement omis afin que le backend conserve le fichier existant.
 */
export function buildAdminBookPayload(
  book: Book,
  meta: BookSaveMeta,
): AdminBookInput {
  const normalizedPrice = Math.max(1, Math.round(Number(book.price) || 0))
  const normalizedPages =
    typeof book.pages === "number" && Number.isFinite(book.pages) && book.pages > 0
      ? Math.round(book.pages)
      : undefined
  const normalizedYear =
    typeof book.year === "number" &&
    Number.isFinite(book.year) &&
    book.year >= 1000 &&
    book.year <= 2100
      ? Math.round(book.year)
      : undefined
  const normalizedLanguage =
    book.language?.trim().toLowerCase() === "en" ? "en" : "fr"

  const payload: AdminBookInput = {
    title: book.title.trim(),
    author: book.author.trim(),
    category: book.category.trim(),
    price: normalizedPrice,
    language: normalizedLanguage,
    description: book.description.trim() || undefined,
    status: book.published ? "published" : "draft",
  }

  if (book.subtitle?.trim()) {
    payload.subtitle = book.subtitle.trim()
  }
  if (normalizedPages !== undefined) {
    payload.pages = normalizedPages
  }
  if (normalizedYear !== undefined) {
    payload.year = normalizedYear
  }
  if (book.cover?.trim()) {
    payload.cover = book.cover.trim()
  }

  const shouldSendEpub = !meta.isEdit || meta.epubReplaced
  if (shouldSendEpub) {
    if (book.file_url?.trim()) {
      payload.file_url = book.file_url.trim()
    }
    if (book.epub_filename?.trim()) {
      payload.epub_filename = book.epub_filename.trim()
    }
  }

  return payload
}

/**
 * Normalise un nom de catégorie de la même manière que le backend pour détecter
 * les doublons : insensible à la casse, aux accents et au « s » final.
 */
export function normalizeCategoryKey(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
  if (cleaned.length > 1 && cleaned.endsWith("s")) {
    return cleaned.slice(0, -1)
  }
  return cleaned
}

export function findMatchingCategory<T extends { name: string }>(
  categories: T[],
  queryName: string,
): T | undefined {
  const trimmed = queryName.trim()
  if (!trimmed) return undefined

  const lower = trimmed.toLowerCase()
  const exact = categories.find((cat) => cat.name.trim().toLowerCase() === lower)
  if (exact) return exact

  const normalizedTarget = normalizeCategoryKey(trimmed)
  return categories.find(
    (cat) => normalizeCategoryKey(cat.name) === normalizedTarget,
  )
}

export function extractCategoryFromErrorDetails(
  details: unknown,
): AdminCategory | undefined {
  if (!details || typeof details !== "object") return undefined
  const record = details as Record<string, unknown>
  const candidate =
    record.category ??
    (record.detail && typeof record.detail === "object"
      ? (record.detail as Record<string, unknown>).category
      : undefined)

  if (
    candidate &&
    typeof candidate === "object" &&
    "name" in candidate &&
    typeof (candidate as { name: unknown }).name === "string"
  ) {
    const raw = candidate as Record<string, unknown>
    return {
      id: String(raw.id ?? ""),
      name: String(raw.name),
      slug: String(raw.slug ?? ""),
      description:
        typeof raw.description === "string" ? raw.description : null,
      books_count:
        typeof raw.books_count === "number" ? raw.books_count : 0,
    }
  }
  return undefined
}

export function buildAdminBookPreviewUrl(
  apiBaseUrl: string,
  bookId: string,
): string {
  const base = apiBaseUrl.replace(/\/+$/, "")
  return `${base}/api/v1/admin/books/${encodeURIComponent(bookId)}/preview/`
}
