import type { Metadata } from "next"
import {
  buildPublicPageMetadata,
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
} from "@/lib/seo"
import { RouteEntry } from "./route-entry"

export const metadata: Metadata = buildPublicPageMetadata({
  title: DEFAULT_SITE_TITLE,
  absoluteTitle: DEFAULT_SITE_TITLE,
  description: DEFAULT_SITE_DESCRIPTION,
  path: "/",
})

export default function HomePage() {
  return <RouteEntry view="home" />
}
