import type { Metadata } from "next"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage"

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description:
    "Demandez un lien de réinitialisation pour retrouver l’accès à votre compte YéYéBook.",
  robots: { index: false, follow: false },
}

export default function ForgotPasswordRoute() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-surface-secondary-bg">
          <Loader2
            className="h-8 w-8 animate-spin text-brand-primary"
            aria-label="Chargement…"
          />
        </main>
      }
    >
      <ForgotPasswordPage />
    </Suspense>
  )
}
