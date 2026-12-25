import type { Metadata } from "next"
import { RouteEntry } from "../../route-entry"

export const metadata: Metadata = {
  title: "Confirmation de commande",
  description:
    "Votre commande YéYéBook est confirmée. Retrouvez vos e-books dans votre bibliothèque.",
  robots: { index: false, follow: false },
}

export default function ConfirmationRoute() {
  return <RouteEntry view="confirmation" />
}
