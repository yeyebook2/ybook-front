"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, CheckCircle2, RotateCcw, ShieldAlert } from "lucide-react"

import { Toast, type ToastVariant } from "@/components/ui/Toast"
import { setPendingToast } from "@/lib/pending-toast"

import { INVALID_RESET_TOKEN_MESSAGE } from "../auth.api"
import { AuthShell } from "../components/AuthShell"
import { ResetPasswordForm } from "../components/ResetPasswordForm"

type ResetViewStatus = "form" | "invalid_token" | "success"

type ToastState = {
  message: string
  variant: ToastVariant
} | null

const REDIRECT_DELAY_MS = 2500

export function ResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlToken = searchParams.get("token")?.trim() ?? ""
  const [token, setToken] = useState(urlToken)

  const [status, setStatus] = useState<ResetViewStatus>("form")
  const [statusMessage, setStatusMessage] = useState("")
  const [toast, setToast] = useState<ToastState>(null)

  useEffect(() => {
    if (!urlToken) return
    setToken(urlToken)
    if (typeof window !== "undefined" && window.location.search) {
      try {
        window.history.replaceState(null, "", window.location.pathname)
      } catch {}
    }
  }, [urlToken])

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "default") => {
      const clean = message.trim()
      if (!clean) return
      setToast({ message: clean, variant })
    },
    [],
  )

  useEffect(() => {
    if (!toast) return
    const duration =
      toast.variant === "error" || toast.variant === "warning" ? 6500 : 4500
    const timer = setTimeout(() => setToast(null), duration)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (status !== "success") return
    const timer = setTimeout(() => {
      router.push("/login")
    }, REDIRECT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [router, status])

  const effectiveStatus: ResetViewStatus | "missing_token" = !token
    ? "missing_token"
    : status

  return (
    <>
      <AuthShell
        eyebrow="Sécurité du compte"
        title="Réinitialiser le mot de passe"
        description="Définissez un nouveau mot de passe pour sécuriser votre compte et retrouver votre bibliothèque."
        footerPrompt="Vous avez déjà vos identifiants ?"
        footerAction="Retour à la connexion"
        onFooterAction={() => router.push("/login")}
        onBack={() => router.push("/")}
      >
        {effectiveStatus === "missing_token" ? (
          <div
            role="alert"
            className="flex flex-col gap-xl rounded-corner-lg border border-danger/25 bg-state-error-bg p-xl animate-fade"
          >
            <div className="flex items-start gap-md">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-corner-full bg-danger/10 text-danger">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-xs">
                <h2 className="font-serif text-heading font-bold text-text-primary">
                  Lien de réinitialisation invalide
                </h2>
                <p className="text-label-sm leading-relaxed text-text-secondary">
                  Aucun jeton de réinitialisation n’a été détecté dans cette
                  adresse. Utilisez le lien complet reçu par e-mail ou effectuez
                  une nouvelle demande.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={() => router.push("/mot-de-passe-oublie")}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-brand-primary px-xl py-md text-label-sm font-semibold text-on-brand shadow-sm transition-colors hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Faire une nouvelle demande</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        ) : effectiveStatus === "invalid_token" ? (
          <div
            role="alert"
            className="flex flex-col gap-xl rounded-corner-lg border border-danger/25 bg-state-error-bg p-xl animate-fade"
          >
            <div className="flex items-start gap-md">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-corner-full bg-danger/10 text-danger">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-xs">
                <h2 className="font-serif text-heading font-bold text-text-primary">
                  Lien expiré ou déjà utilisé
                </h2>
                <p className="text-label-sm leading-relaxed text-text-secondary">
                  {statusMessage || INVALID_RESET_TOKEN_MESSAGE}
                </p>
                <p className="text-video-title leading-relaxed text-text-tertiary">
                  Par mesure de sécurité, les liens de réinitialisation expirent
                  au bout de 30 minutes et ne peuvent être utilisés qu’une seule
                  fois.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={() => router.push("/mot-de-passe-oublie")}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-brand-primary px-xl py-md text-label-sm font-semibold text-on-brand shadow-sm transition-colors hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Refaire une demande</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        ) : effectiveStatus === "success" ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-xl rounded-corner-lg border border-emerald-200 bg-emerald-50/70 p-xl animate-fade"
          >
            <div className="flex items-start gap-md">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-corner-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-xs">
                <h2 className="font-serif text-heading font-bold text-text-primary">
                  Mot de passe mis à jour !
                </h2>
                <p className="text-label-sm leading-relaxed text-text-secondary">
                  {statusMessage}
                </p>
                <p className="text-video-title leading-relaxed text-text-tertiary">
                  Tous vos appareils ont été déconnectés par sécurité. Vous allez
                  être redirigé vers la page de connexion…
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push("/login")}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-brand-primary px-xl py-md text-label-sm font-semibold text-on-brand shadow-sm transition-colors hover:bg-brand-hover"
            >
              <span>Se connecter maintenant</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <ResetPasswordForm
            token={token}
            onSuccess={(message) => {
              setStatusMessage(message)
              setStatus("success")
              setPendingToast({
                message:
                  "Mot de passe réinitialisé. Connectez-vous avec votre nouveau mot de passe.",
                variant: "success",
              })
              showToast(message, "success")
            }}
            onInvalidToken={(message) => {
              setStatusMessage(message)
              setStatus("invalid_token")
              showToast(message, "error")
            }}
            onError={(message) => showToast(message, "error")}
          />
        )}
      </AuthShell>

      {toast ? (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </>
  )
}
