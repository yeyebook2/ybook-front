import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Administration",
  description: "Espace d’administration YéYéBook.",
  robots: { index: false, follow: false },
}

export default function YeyeAdminAdminRoute() {
  return <RouteEntry view="admin" />
}
