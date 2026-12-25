import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/yeye-admin-admin",
          "/compte",
          "/dashboard",
          "/library",
          "/checkout",
          "/confirmation",
          "/reinitialiser-mot-de-passe",
          "/mot-de-passe-oublie",
          "/login",
          "/register",
          "/lecture",
          "/reader",
          "/api",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
