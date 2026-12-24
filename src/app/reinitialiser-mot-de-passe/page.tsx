import type { Metadata } from "next"
import { Suspense } from "react"
import { Loader2 } from "lucide-react"

import { ResetPasswordPage } from "@/features/auth/pages/ResetPasswordPage"

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe",
  description:
    "Choisissez un nouveau mot de passe sécurisé pour votre compte YéYéBook.",
  robots: {
    index: false,
    follow: false,
  },
}

export default function ResetPasswordRoute() {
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
      <ResetPasswordPage />
    </Suspense>
  )
}
