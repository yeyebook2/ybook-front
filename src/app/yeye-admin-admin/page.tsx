import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Page introuvable",
  description: "La page que vous recherchez n’existe pas ou a été déplacée.",
  robots: { index: false, follow: false },
}

export default function YeyeAdminAdminRoute() {
  return <RouteEntry view="admin" />
}
