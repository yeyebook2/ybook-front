import { shouldRestartFromSearchParam } from "@/features/reader/reading-progress.utils"
import { RouteEntry } from "../../route-entry"

export const metadata = { title: "Lecteur" }

export default async function ReaderRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ restart?: string | string[] }>
}) {
  const { slug } = await params
  const resolvedSearchParams = await searchParams
  const readerRestart = shouldRestartFromSearchParam(
    resolvedSearchParams?.restart,
  )
  return (
    <RouteEntry
      view="reader"
      readerSlug={slug}
      readerRestart={readerRestart}
    />
  )
}
