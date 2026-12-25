import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Connexion",
  description:
    "Connectez-vous à votre compte YéYéBook pour accéder à votre bibliothèque et reprendre vos lectures.",
  robots: { index: false, follow: false },
}

export default function LoginRoute() {
  return <RouteEntry view="login" />
}
