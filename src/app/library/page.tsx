import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Ma bibliothèque",
  description:
    "Retrouvez l’ensemble de vos e-books achetés sur YéYéBook et poursuivez votre lecture en ligne.",
  robots: { index: false, follow: false },
}

export default function LibraryRoute() {
  return <RouteEntry view="library" />
}
