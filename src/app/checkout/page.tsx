import type { Metadata } from "next"
import { RouteEntry } from "../route-entry"

export const metadata: Metadata = {
  title: "Finaliser la commande",
  description:
    "Finalisez votre commande d’e-books YéYéBook via la passerelle de paiement sécurisée FedaPay.",
  robots: { index: false, follow: false },
}

export default function CheckoutRoute() {
  return <RouteEntry view="checkout" />
}
