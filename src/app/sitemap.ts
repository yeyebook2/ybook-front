import type { MetadataRoute } from "next"
import { fetchPublishedBooksForSitemap, SITE_URL } from "@/lib/seo"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${SITE_URL}/catalog`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/faq`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/cgv`,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/confidentialite`,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/mentions-legales`,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ]

  const books = await fetchPublishedBooksForSitemap()
  const bookPages: MetadataRoute.Sitemap = books.map((book) => ({
    url: `${SITE_URL}/books/${encodeURIComponent(book.slug)}`,
    lastModified: book.lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }))

  return [...staticPages, ...bookPages]
}
