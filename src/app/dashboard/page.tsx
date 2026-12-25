import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Mon espace",
  description:
    "Consultez votre tableau de bord lecteur, vos commandes et votre profil sur YéYéBook.",
  robots: { index: false, follow: false },
}

export default function DashboardRoute() {
  return <RouteEntry view="dashboard" />
}
