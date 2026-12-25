import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

describe("SEO : robots.txt, sitemap.xml & métadonnées Open Graph des fiches livres", () => {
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

  it("SEO-01 : robots.ts autorise le site public, bloque les zones privées et déclare le sitemap officiel", async () => {
    const { default: robots } = await import("@/app/robots")
    const config = robots()

    expect(config.sitemap).toBe("https://www.yeyebook.africa/sitemap.xml")

    const rules = Array.isArray(config.rules) ? config.rules : [config.rules]
    expect(rules.length).toBeGreaterThan(0)
    const primaryRule = rules[0]
    expect(primaryRule.userAgent).toBe("*")
    expect(primaryRule.allow).toBe("/")

    const disallowed = Array.isArray(primaryRule.disallow)
      ? primaryRule.disallow
      : [primaryRule.disallow]

    for (const privatePath of [
      "/admin",
      "/compte",
      "/dashboard",
      "/library",
      "/checkout",
      "/reinitialiser-mot-de-passe",
      "/lecture",
      "/reader",
      "/api",
    ]) {
      expect(disallowed).toContain(privatePath)
    }

    // SÉCURITÉ : robots.txt ne doit JAMAIS divulguer la route furtive d'administration
    expect(disallowed).not.toContain("/yeye-admin-admin")
    for (const entry of disallowed) {
      expect(String(entry).toLowerCase()).not.toContain("yeye-admin")
    }
  })

  it("SEO-01b : la route furtive d'administration renvoie des métadonnées 404 neutres en noindex", async () => {
    const { metadata } = await import("@/app/yeye-admin-admin/page")
    expect(metadata.robots).toEqual({ index: false, follow: false })
    expect(String(metadata.title).toLowerCase()).not.toContain("admin")
    expect(String(metadata.description).toLowerCase()).not.toContain("admin")
  })

  it("SEO-02 : sitemap.ts inclut les pages publiques et les livres publiés issus de GET /api/v1/books (avec pagination)", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("page=1")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            page: 1,
            limit: 100,
            total: 3,
            total_pages: 2,
            items: [
              {
                slug: "les-soleils-des-independances",
                published: true,
                updated_at: "2026-04-01T10:00:00Z",
              },
              {
                slug: "brouillon-cache",
                published: false,
                status: "draft",
              },
            ],
          }),
        } as unknown as Response
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          page: 2,
          limit: 100,
          total: 3,
          total_pages: 2,
          items: [
            {
              slug: "une-si-longue-lettre",
              status: "published",
              published_at: "2026-04-02T12:00:00Z",
            },
          ],
        }),
      } as unknown as Response
    })
    globalThis.fetch = fetchMock

    const { default: sitemap } = await import("@/app/sitemap")
    const entries = await sitemap()
    const urls = entries.map((e) => e.url)

    expect(urls).toContain("https://www.yeyebook.africa")
    expect(urls).toContain("https://www.yeyebook.africa/catalog")
    expect(urls).toContain("https://www.yeyebook.africa/cgv")
    expect(urls).toContain("https://www.yeyebook.africa/confidentialite")
    expect(urls).toContain("https://www.yeyebook.africa/mentions-legales")
    expect(urls).toContain("https://www.yeyebook.africa/contact")
    expect(urls).toContain("https://www.yeyebook.africa/faq")

    expect(urls).toContain(
      "https://www.yeyebook.africa/books/les-soleils-des-independances",
    )
    expect(urls).toContain(
      "https://www.yeyebook.africa/books/une-si-longue-lettre",
    )
    expect(urls).not.toContain(
      "https://www.yeyebook.africa/books/brouillon-cache",
    )
  })

  it("SEO-03 : sitemap.ts reste résilient si l'API est indisponible et renvoie toujours les pages publiques", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new TypeError("Failed to fetch"))

    const { default: sitemap } = await import("@/app/sitemap")
    const entries = await sitemap()
    const urls = entries.map((e) => e.url)

    expect(urls).toContain("https://www.yeyebook.africa")
    expect(urls).toContain("https://www.yeyebook.africa/catalog")
    expect(urls).toContain("https://www.yeyebook.africa/cgv")
  })

  it("SEO-03b : sitemap.ts bascule automatiquement sur limit=20 si le backend rejette limit=50 (ex. 422)", async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("limit=50")) {
        return {
          ok: false,
          status: 422,
          json: async () => ({ detail: "limit must be <= 20" }),
        } as unknown as Response
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          page: 1,
          limit: 20,
          total: 1,
          total_pages: 1,
          items: [{ slug: "roman-togo", published: true }],
        }),
      } as unknown as Response
    })
    globalThis.fetch = fetchMock

    const { default: sitemap } = await import("@/app/sitemap")
    const entries = await sitemap()
    expect(entries.map((e) => e.url)).toContain(
      "https://www.yeyebook.africa/books/roman-togo",
    )
  })

  it("SEO-03c : exclut strictement les livres fictifs de test du sitemap et les marque en noindex", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        page: 1,
        limit: 50,
        total: 3,
        total_pages: 1,
        items: [
          { slug: "the-case-book-of-sherlok-holmes", published: true },
          { slug: "pret-pour-la-lecture-2", published: true },
          { slug: "vrai-roman-africain", published: true },
        ],
      }),
    } as unknown as Response)

    const { default: sitemap } = await import("@/app/sitemap")
    const { buildBookMetadata } = await import("@/lib/seo")

    const entries = await sitemap()
    const urls = entries.map((e) => e.url)

    expect(urls).toContain("https://www.yeyebook.africa/books/vrai-roman-africain")
    expect(urls).not.toContain(
      "https://www.yeyebook.africa/books/the-case-book-of-sherlok-holmes",
    )
    expect(urls).not.toContain(
      "https://www.yeyebook.africa/books/pret-pour-la-lecture-2",
    )

    const testMeta = buildBookMetadata("pret-pour-la-lecture-2", {
      slug: "pret-pour-la-lecture-2",
      title: "Test",
      author: "Test",
      description: "Test",
    })
    expect(testMeta.robots).toEqual({ index: false, follow: false })

    const realMeta = buildBookMetadata("vrai-roman-africain", {
      slug: "vrai-roman-africain",
      title: "Vrai Roman",
      author: "Auteur",
      description: "Description",
    })
    expect(realMeta.robots).toBeUndefined()
  })

  it("SEO-04 : buildBookMetadata génère title, description courte, canonical et Open Graph (couverture) pour un livre", async () => {
    const { buildBookMetadata } = await import("@/lib/seo")

    const meta = buildBookMetadata("le-baobab-fou", {
      slug: "le-baobab-fou",
      title: "Le Baobab fou",
      author: "Ken Bugul",
      description:
        "Un récit autobiographique bouleversant sur la quête d'identité entre l'Afrique de l'Ouest et l'Europe, porté par une écriture poétique et incisive qui traverse les générations.",
      cover: "https://cdn.yeyebook.africa/covers/baobab.jpg",
      category: "Roman",
    })

    expect(meta.title).toBe("Le Baobab fou de Ken Bugul")
    expect(typeof meta.description).toBe("string")
    expect((meta.description as string).length).toBeLessThanOrEqual(160)
    expect(meta.description).toContain("Le Baobab fou")
    expect(meta.alternates?.canonical).toBe("/books/le-baobab-fou")
    expect(meta.openGraph?.title).toBe("Le Baobab fou de Ken Bugul — YéYéBook")
    expect(meta.openGraph?.url).toBe(
      "https://www.yeyebook.africa/books/le-baobab-fou",
    )
    const ogImages = meta.openGraph?.images
    expect(Array.isArray(ogImages)).toBe(true)
    expect((ogImages as Array<{ url: string }>)[0]?.url).toBe(
      "https://cdn.yeyebook.africa/covers/baobab.jpg",
    )
  })

  it("SEO-05 : buildBookMetadata fournit un repli propre si le livre est indisponible", async () => {
    const { buildBookMetadata } = await import("@/lib/seo")

    const meta = buildBookMetadata("titre-inconnu", null)
    expect(meta.title).toBe("Fiche livre")
    expect(meta.alternates?.canonical).toBe("/books/titre-inconnu")
    expect(meta.openGraph?.url).toBe(
      "https://www.yeyebook.africa/books/titre-inconnu",
    )
  })
})
