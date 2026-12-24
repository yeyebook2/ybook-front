import App, { type View } from "@/App"

export function RouteEntry({
  view = "home",
  bookSlug,
  readerSlug,
  readerRestart = false,
}: {
  view?: View
  bookSlug?: string
  readerSlug?: string
  readerRestart?: boolean
}) {
  return (
    <App
      key={view}
      initialView={view}
      initialBookSlug={bookSlug}
      initialReaderSlug={readerSlug}
      initialReaderRestart={readerRestart}
    />
  )
}
