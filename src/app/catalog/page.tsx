import type { Metadata } from "next"
import { buildPublicPageMetadata } from "@/lib/seo"
import { RouteEntry } from "../route-entry"

const CATALOG_DESCRIPTION =
  "Explorez notre catalogue d’e-books d’auteurs africains francophones : romans, poésie, histoire, contes et essais en FCFA, accessibles immédiatement en ligne."

export const metadata: Metadata = buildPublicPageMetadata({
  title: "Catalogue des e-books africains",
  description: CATALOG_DESCRIPTION,
  path: "/catalog",
})

export default function CatalogRoute() {
  return <RouteEntry view="catalog" />
}
