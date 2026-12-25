import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Créer un compte",
  description:
    "Créez votre compte lecteur YéYéBook pour acheter et lire en ligne des e-books d’auteurs africains francophones.",
  robots: { index: false, follow: false },
}

export default function RegisterRoute() {
  return <RouteEntry view="register" />
}
