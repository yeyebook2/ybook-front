import type { Metadata } from "next"
import { buildBookMetadata, fetchBookForMetadata } from "@/lib/seo"
import { RouteEntry } from "../../route-entry"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const book = await fetchBookForMetadata(slug)
  return buildBookMetadata(slug, book)
}

export default async function BookDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <RouteEntry view="details" bookSlug={slug} />
}
