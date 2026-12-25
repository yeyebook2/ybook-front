import type { Metadata } from "next"
import { createApiHeaders } from "@/lib/api-headers"

export const SITE_URL = "https://www.yeyebook.africa"
export const SITE_NAME = "YéYéBook"
export const DEFAULT_SITE_TITLE =
  "YéYéBook — Le nouveau souffle de la littérature africaine"
export const DEFAULT_SITE_DESCRIPTION =
  "Découvrez et lisez en ligne des e-books d’auteurs africains francophones. Paiement simple par Mobile Money, accès immédiat dans votre bibliothèque YéYéBook."
export const DEFAULT_OG_IMAGE_PATH = "/brand/ybook-logo-primary.png"

// Slugs de livres de test / sandbox à exclure strictement du sitemap et de l'indexation Google
export const EXCLUDED_TEST_BOOK_SLUGS = new Set([
  "the-case-book-of-sherlok-holmes",
  "pret-pour-la-lecture-2",
])

export function isExcludedTestBookSlug(slug: string | undefined): boolean {
  if (!slug) return false
  return EXCLUDED_TEST_BOOK_SLUGS.has(slug.trim().toLowerCase())
}

export type SeoBookEntry = {
  slug: string
  title: string
  author: string
  description: string
  cover?: string
  category?: string
  lastModified?: Date
}

type RawBookRecord = {
  slug?: string
  title?: string
  author?: string | { name?: string }
  author_name?: string
  description?: string
  summary?: string
  cover_url?: string
  cover?: string
  category?: string
  category_name?: string
  published?: boolean
  status?: string
  updated_at?: string
  published_at?: string
  created_at?: string
}

type RawBooksListResponse = {
  items?: RawBookRecord[]
  books?: RawBookRecord[]
  page?: number
  limit?: number
  total?: number
  total_pages?: number
}

export function resolveServerApiBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.BACKEND_INTERNAL_URL ||
    ""
  return raw.trim().replace(/\/+$/, "")
}

export function resolveAbsoluteImageUrl(
  imageUrl: string | undefined,
  apiBaseUrl?: string,
): string | undefined {
  if (!imageUrl || !imageUrl.trim()) return undefined
  const trimmed = imageUrl.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith("/brand/")) return `${SITE_URL}${trimmed}`
  if (trimmed.startsWith("/") && apiBaseUrl) return `${apiBaseUrl}${trimmed}`
  if (trimmed.startsWith("/")) return `${SITE_URL}${trimmed}`
  return undefined
}

export function cleanAndTruncateText(
  raw: string | undefined,
  maxLength = 155,
): string {
  if (!raw) return ""
  const cleaned = raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (cleaned.length <= maxLength) return cleaned
  const sliced = cleaned.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(" ")
  const cut = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced
  return `${cut.replace(/[.,;:\-–—]+$/, "").trim()}…`
}

function extractAuthorName(book: RawBookRecord): string {
  if (typeof book.author === "string" && book.author.trim()) {
    return book.author.trim()
  }
  if (book.author && typeof book.author === "object" && book.author.name?.trim()) {
    return book.author.name.trim()
  }
  if (book.author_name?.trim()) return book.author_name.trim()
  return "Auteur YéYéBook"
}

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function isPublishedBookRecord(book: RawBookRecord): boolean {
  if (!book.slug || !book.slug.trim()) return false
  if (isExcludedTestBookSlug(book.slug)) return false
  if (book.published === false) return false
  if (book.status && book.status !== "published") return false
  return true
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 4500,
  options?: { noStore?: boolean },
): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: createApiHeaders(undefined, { targetUrl: url }),
      signal: controller.signal,
      ...(options?.noStore
        ? { cache: "no-store" as const }
        : { next: { revalidate: 300 } }),
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchPublishedBooksForSitemap(): Promise<
  Array<{ slug: string; lastModified?: Date }>
> {
  const apiBase = resolveServerApiBaseUrl()
  if (!apiBase) return []

  const results: Array<{ slug: string; lastModified?: Date }> = []
  const seen = new Set<string>()
  let limit = 50
  const maxPages = 40

  for (let page = 1; page <= maxPages; page++) {
    let url = `${apiBase}/api/v1/books?page=${page}&limit=${limit}`
    let data = await fetchJsonWithTimeout<RawBooksListResponse>(url, 4500, {
      noStore: true,
    })
    if (!data && page === 1 && limit > 20) {
      limit = 20
      url = `${apiBase}/api/v1/books?page=${page}&limit=${limit}`
      data = await fetchJsonWithTimeout<RawBooksListResponse>(url, 4500, {
        noStore: true,
      })
    }
    if (!data) break

    const rawItems = data.items ?? data.books ?? []
    if (!Array.isArray(rawItems) || rawItems.length === 0) break

    for (const item of rawItems) {
      if (!isPublishedBookRecord(item)) continue
      const slug = item.slug!.trim()
      if (seen.has(slug)) continue
      seen.add(slug)
      results.push({
        slug,
        lastModified: parseDate(
          item.updated_at || item.published_at || item.created_at,
        ),
      })
    }

    const totalPages =
      typeof data.total_pages === "number" && data.total_pages > 0
        ? data.total_pages
        : typeof data.total === "number" && data.total > 0
          ? Math.ceil(data.total / (data.limit || limit))
          : 1

    if (page >= totalPages) break
  }

  return results
}

export async function fetchBookForMetadata(
  slug: string,
): Promise<SeoBookEntry | null> {
  const apiBase = resolveServerApiBaseUrl()
  if (!apiBase || !slug.trim()) return null

  const url = `${apiBase}/api/v1/books/${encodeURIComponent(slug)}`
  const payload = await fetchJsonWithTimeout<
    | { book?: RawBookRecord; items?: RawBookRecord[] }
    | RawBookRecord
  >(url, 4000)

  if (!payload || typeof payload !== "object") return null

  const rawBook: RawBookRecord | undefined =
    "book" in payload && payload.book
      ? payload.book
      : "items" in payload && Array.isArray(payload.items)
        ? payload.items[0]
        : "title" in payload
          ? (payload as RawBookRecord)
          : undefined

  if (!rawBook?.title) return null

  return {
    slug: rawBook.slug || slug,
    title: rawBook.title.trim(),
    author: extractAuthorName(rawBook),
    description: (rawBook.description || rawBook.summary || "").trim(),
    cover: resolveAbsoluteImageUrl(rawBook.cover_url || rawBook.cover, apiBase),
    category: rawBook.category || rawBook.category_name,
    lastModified: parseDate(
      rawBook.updated_at || rawBook.published_at || rawBook.created_at,
    ),
  }
}

export function buildPublicPageMetadata(params: {
  title: string
  absoluteTitle?: string
  description: string
  path: string
}): Metadata {
  const fullUrl = params.path === "/" ? SITE_URL : `${SITE_URL}${params.path}`
  const fullTitle = params.absoluteTitle || `${params.title} — ${SITE_NAME}`
  return {
    title: params.absoluteTitle ? { absolute: params.absoluteTitle } : params.title,
    description: params.description,
    alternates: { canonical: params.path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "fr_FR",
      url: fullUrl,
      title: fullTitle,
      description: params.description,
      images: [
        {
          url: `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`,
          alt: DEFAULT_SITE_TITLE,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: params.description,
      images: [`${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`],
    },
  }
}

export function buildBookMetadata(
  slug: string,
  book: SeoBookEntry | null,
): Metadata {
  const canonicalPath = `/books/${encodeURIComponent(slug)}`
  const fullUrl = `${SITE_URL}${canonicalPath}`
  const excludedTestBook = isExcludedTestBookSlug(slug)
  const robotsConfig = excludedTestBook
    ? { index: false, follow: false }
    : undefined

  if (!book) {
    const fallbackDesc =
      "Découvrez cet e-book africain francophone sur YéYéBook : lecture en ligne immédiate après achat par Mobile Money."
    return {
      title: "Fiche livre",
      description: fallbackDesc,
      alternates: { canonical: canonicalPath },
      ...(robotsConfig ? { robots: robotsConfig } : {}),
      openGraph: {
        type: "book",
        siteName: SITE_NAME,
        locale: "fr_FR",
        url: fullUrl,
        title: `Fiche livre — ${SITE_NAME}`,
        description: fallbackDesc,
        images: [
          {
            url: `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`,
            alt: SITE_NAME,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: `Fiche livre — ${SITE_NAME}`,
        description: fallbackDesc,
      },
    }
  }

  const pageTitle = `${book.title} de ${book.author}`
  const fullTitle = `${pageTitle} — ${SITE_NAME}`
  const summarySource = book.description
    ? `« ${book.title} » de ${book.author} : ${book.description}`
    : `Lisez « ${book.title} » de ${book.author} en ligne sur YéYéBook. E-book africain francophone accessible immédiatement après paiement.`
  const description = cleanAndTruncateText(summarySource, 160)
  const ogImage = book.cover || `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`

  return {
    title: pageTitle,
    description,
    alternates: { canonical: canonicalPath },
    ...(robotsConfig ? { robots: robotsConfig } : {}),
    openGraph: {
      type: "book",
      siteName: SITE_NAME,
      locale: "fr_FR",
      url: fullUrl,
      title: fullTitle,
      description,
      images: [
        {
          url: ogImage,
          alt: `Couverture de « ${book.title} » par ${book.author}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage],
    },
  }
}
