import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import {
  ADMIN_PREVIEW_EPUB_MISSING_MESSAGE,
  PUBLISH_CONFIRM_MESSAGE,
  UNPUBLISH_CONFIRM_MESSAGE,
  adminBookToEditorBook,
  buildAdminBookPayload,
  buildAdminBookPreviewUrl,
  extractCategoryFromErrorDetails,
  findMatchingCategory,
  getNextPublishStatus,
  getPublishResultMessage,
  getPublishToggleConfirmation,
  hasBookEpubFile,
  isAdminBookPublished,
  normalizeCategoryKey,
  resolveReturnedPublishStatus,
} from "@/features/admin/admin-books.utils"
import type { AdminBook, AdminCategory } from "@/features/admin/types"

describe("ADMIN LIVRES & CATÉGORIES : publication, édition has_file, catégories dynamiques et aperçu", () => {
  const originalFetch = globalThis.fetch
  const originalEnv = process.env

  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_BASE_URL: "https://api.yeyebook.africa",
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    process.env = originalEnv
  })

  it("ADM-PUB-01 : envoie 'published' pour un brouillon et 'draft' pour un livre publié (jamais l'inverse)", () => {
    const draftBook = { status: "draft", published: false }
    const draftStatusOnly = { status: "draft" }
    const publishedBook = { status: "published", published: true }
    const publishedStatusOnly = { status: "published" }

    expect(isAdminBookPublished(draftBook)).toBe(false)
    expect(isAdminBookPublished(draftStatusOnly)).toBe(false)
    expect(getNextPublishStatus(draftBook)).toBe("published")
    expect(getNextPublishStatus(draftStatusOnly)).toBe("published")

    expect(isAdminBookPublished(publishedBook)).toBe(true)
    expect(isAdminBookPublished(publishedStatusOnly)).toBe(true)
    expect(getNextPublishStatus(publishedBook)).toBe("draft")
    expect(getNextPublishStatus(publishedStatusOnly)).toBe("draft")
  })

  it("ADM-PUB-02 : retourne les messages de confirmation exacts et lit le status renvoyé par l'API", async () => {
    expect(getPublishToggleConfirmation("published")).toBe(
      PUBLISH_CONFIRM_MESSAGE,
    )
    expect(PUBLISH_CONFIRM_MESSAGE).toBe(
      "Publier ce livre ? Il sera visible et achetable par tous.",
    )
    expect(getPublishToggleConfirmation("draft")).toBe(
      UNPUBLISH_CONFIRM_MESSAGE,
    )
    expect(UNPUBLISH_CONFIRM_MESSAGE).toBe("Retirer ce livre du catalogue ?")

    expect(
      resolveReturnedPublishStatus({ success: true, status: "published" }, "draft"),
    ).toBe("published")
    expect(
      resolveReturnedPublishStatus({ success: true, status: "draft" }, "published"),
    ).toBe("draft")
    expect(getPublishResultMessage("Mon Livre", "published")).toContain("publié")
    expect(getPublishResultMessage("Mon Livre", "draft")).toContain("brouillon")

    const { toggleBookPublishApi } = await import("@/features/admin/admin.api")
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ success: true, status: "published" }),
    } as unknown as Response)
    globalThis.fetch = fetchMock

    const res = await toggleBookPublishApi("book-123", "published")
    expect(res.status).toBe("published")
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain("/api/v1/admin/books/book-123/status")
    expect(init.method).toBe("PATCH")
    expect(JSON.parse(init.body)).toEqual({ status: "published" })
  })

  it("ADM-PUB-03 : propage exactement le message d'erreur 409 EPUB_REQUIRED ou COVER_REQUIRED", async () => {
    const { toggleBookPublishApi } = await import("@/features/admin/admin.api")
    const { ApiError } = await import("@/lib/api-errors")

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      headers: new Headers(),
      json: async () => ({
        detail: {
          code: "EPUB_REQUIRED",
          message: "Ajoutez un fichier ePub avant de publier ce livre.",
        },
      }),
    } as unknown as Response)

    let caught: unknown
    try {
      await toggleBookPublishApi("book-no-epub", "published")
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).status).toBe(409)
    expect((caught as InstanceType<typeof ApiError>).code).toBe("EPUB_REQUIRED")
    expect((caught as InstanceType<typeof ApiError>).message).toBe(
      "Ajoutez un fichier ePub avant de publier ce livre.",
    )
  })

  it("ADM-EDIT-01 : considère l'ePub présent dès que has_file est true et préserve tous les champs lors de l'édition", () => {
    const adminRow: AdminBook = {
      id: "draft-42",
      slug: "guide-dev-afrique",
      title: "Guide Dev Afrique",
      author: "Kofi Mensah",
      category: "Informatique",
      price: 3500,
      pages: 210,
      year: 2026,
      rating: 0,
      reviews: 0,
      cover: "https://cdn.yeyebook.africa/cover.webp",
      description: "Manuel pratique.",
      status: "draft",
      published: false,
      has_file: true,
      file_url: "books/guide-dev-afrique.epub",
      epub_filename: "guide-dev-afrique.epub",
      file_size: 2_400_000,
      language: "fr",
    }

    expect(hasBookEpubFile({ has_file: true })).toBe(true)
    expect(hasBookEpubFile({ has_file: false })).toBe(false)
    expect(hasBookEpubFile(adminRow)).toBe(true)

    const editorBook = adminBookToEditorBook(adminRow)
    expect(editorBook.has_file).toBe(true)
    expect(editorBook.epub_filename).toBe("guide-dev-afrique.epub")
    expect(editorBook.file_url).toBe("books/guide-dev-afrique.epub")
    expect(editorBook.published).toBe(false)
    expect(editorBook.status).toBe("draft")
    expect(editorBook.language).toBe("fr")
  })

  it("ADM-EDIT-02 : n'envoie PAS file_url ni epub_filename en édition si l'ePub n'a pas été remplacé", () => {
    const book = adminBookToEditorBook({
      id: "book-99",
      title: "Business au Togo",
      author: "Ama K.",
      category: "Business",
      price: 5000,
      pages: 180,
      year: 2026,
      rating: 0,
      reviews: 0,
      cover: "https://cdn.yeyebook.africa/business.jpg",
      description: "Stratégies concrètes.",
      status: "draft",
      published: false,
      has_file: true,
      file_url: "books/old-file.epub",
      epub_filename: "old-file.epub",
      language: "fr",
    })

    // Édition sans remplacement -> file_url et epub_filename omis
    const keepPayload = buildAdminBookPayload(book, {
      isEdit: true,
      epubReplaced: false,
    })
    expect("file_url" in keepPayload).toBe(false)
    expect("epub_filename" in keepPayload).toBe(false)
    expect(keepPayload.status).toBe("draft")

    // Édition avec remplacement -> nouveaux file_url et epub_filename envoyés
    const replacedPayload = buildAdminBookPayload(
      {
        ...book,
        file_url: "books/new-file.epub",
        epub_filename: "new-file.epub",
      },
      { isEdit: true, epubReplaced: true },
    )
    expect(replacedPayload.file_url).toBe("books/new-file.epub")
    expect(replacedPayload.epub_filename).toBe("new-file.epub")

    // Création -> file_url et epub_filename envoyés
    const createPayload = buildAdminBookPayload(book, {
      isEdit: false,
      epubReplaced: false,
    })
    expect(createPayload.file_url).toBe("books/old-file.epub")
    expect(createPayload.epub_filename).toBe("old-file.epub")
  })

  it("ADM-CAT-01 : charge GET /admin/categories, crée via POST /admin/categories (201) et gère 409 CATEGORY_EXISTS (casse, accents, 's' final)", async () => {
    const existingList: AdminCategory[] = [
      { id: "1", name: "Informatique", slug: "informatique", books_count: 4 },
      { id: "2", name: "Business", slug: "business", books_count: 3 },
      { id: "3", name: "Économie", slug: "economie", books_count: 1 },
      { id: "4", name: "Roman", slug: "roman", books_count: 2 },
    ]

    // Normalisation casse + accents + 's' final
    expect(normalizeCategoryKey("Économies")).toBe("economie")
    expect(normalizeCategoryKey("  ROMANS ")).toBe("roman")
    expect(findMatchingCategory(existingList, "economies")?.name).toBe("Économie")
    expect(findMatchingCategory(existingList, "ROMANS")?.name).toBe("Roman")
    expect(findMatchingCategory(existingList, "informatique")?.name).toBe("Informatique")

    // Extraction depuis details d'un 409 si renvoyé par le backend
    expect(
      extractCategoryFromErrorDetails({
        detail: {
          code: "CATEGORY_EXISTS",
          category: { id: "4", name: "Roman", slug: "roman", books_count: 2 },
        },
      })?.name,
    ).toBe("Roman")

    const { getAdminCategoriesApi, createAdminCategoryApi } = await import(
      "@/features/admin/admin.api"
    )
    const { ApiError } = await import("@/lib/api-errors")

    // GET /api/v1/admin/categories
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ success: true, items: existingList }),
    } as unknown as Response)

    const loaded = await getAdminCategoriesApi()
    expect(loaded).toHaveLength(4)
    expect(loaded.map((c) => c.name)).toContain("Informatique")
    expect(loaded.map((c) => c.name)).toContain("Business")

    // POST 201
    const postMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      headers: new Headers(),
      json: async () => ({
        success: true,
        category: {
          id: "5",
          name: "Développement personnel",
          slug: "developpement-personnel",
          description: "Productivité et habitudes",
          books_count: 0,
        },
      }),
    } as unknown as Response)
    globalThis.fetch = postMock

    const created = await createAdminCategoryApi({
      name: "Développement personnel",
      description: "Productivité et habitudes",
    })
    expect(created.category?.name).toBe("Développement personnel")
    expect(JSON.parse(postMock.mock.calls[0][1].body)).toEqual({
      name: "Développement personnel",
      description: "Productivité et habitudes",
    })

    // POST 409 CATEGORY_EXISTS
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      headers: new Headers(),
      json: async () => ({
        detail: {
          code: "CATEGORY_EXISTS",
          message: "La catégorie « Roman » existe déjà.",
        },
      }),
    } as unknown as Response)

    let conflictErr: unknown
    try {
      await createAdminCategoryApi({ name: "Romans" })
    } catch (err) {
      conflictErr = err
    }
    expect(conflictErr).toBeInstanceOf(ApiError)
    expect((conflictErr as InstanceType<typeof ApiError>).status).toBe(409)
    expect((conflictErr as InstanceType<typeof ApiError>).code).toBe(
      "CATEGORY_EXISTS",
    )
  })

  it("CAT-PUB-01 : charge GET /api/v1/categories pour les catégories publiques ayant des livres publiés", async () => {
    const { getPublicCategoriesApi } = await import(
      "@/features/catalog/catalog.api"
    )

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({
        success: true,
        items: [
          { id: "1", name: "Informatique", slug: "informatique", books_count: 4 },
          { id: "2", name: "Business", slug: "business", books_count: 3 },
        ],
      }),
    } as unknown as Response)
    globalThis.fetch = fetchMock

    const categories = await getPublicCategoriesApi()
    expect(fetchMock.mock.calls[0][0]).toContain("/api/v1/categories")
    expect(categories).toHaveLength(2)
    expect(categories[0].books_count).toBe(4)
  })

  it("ADM-PREV-01 : construit l'URL exacte d'aperçu admin et le message 404 EPUB_NOT_AVAILABLE", () => {
    expect(
      buildAdminBookPreviewUrl("https://api.yeyebook.africa/", "book-abc-1"),
    ).toBe("https://api.yeyebook.africa/api/v1/admin/books/book-abc-1/preview/")

    expect(ADMIN_PREVIEW_EPUB_MISSING_MESSAGE).toBe(
      "Aucun fichier ePub n'est rattaché à ce livre.",
    )
  })
})
