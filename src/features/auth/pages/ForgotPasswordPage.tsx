"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, CheckCircle2, Mail } from "lucide-react"

import { Toast, type ToastVariant } from "@/components/ui/Toast"

import { AuthShell } from "../components/AuthShell"
import { ForgotPasswordForm } from "../components/ForgotPasswordForm"

type ToastState = {
  message: string
  variant: ToastVariant
} | null

export function ForgotPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialEmail = searchParams.get("email")?.trim() ?? ""

  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const [submittedEmail, setSubmittedEmail] = useState("")
  const [toast, setToast] = useState<ToastState>(null)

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

  return (
    <>
      <AuthShell
        eyebrow="Récupération de compte"
        title="Mot de passe oublié ?"
        description="Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation."
        footerPrompt="Vous vous souvenez de votre mot de passe ?"
        footerAction="Retour à la connexion"
        onFooterAction={() => router.push("/login")}
        onBack={() => router.push("/")}
      >
        {sentMessage ? (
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
                  Vérifiez votre boîte de réception
                </h2>
                <p className="text-label-sm leading-relaxed text-text-secondary">
                  {sentMessage}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-sm rounded-corner-md border border-border-secondary bg-surface-bg p-md text-video-title leading-relaxed text-text-secondary">
              <Mail
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                aria-hidden="true"
              />
              <p>
                Le lien de réinitialisation est valable{" "}
                <strong className="font-semibold text-text-primary">
                  30 minutes
                </strong>
                . Pensez à vérifier vos courriers indésirables (spams)
                {submittedEmail ? (
                  <>
                    {" "}
                    pour{" "}
                    <span className="font-medium text-text-primary">
                      {submittedEmail}
                    </span>
                  </>
                ) : null}
                .
              </p>
            </div>

            <div className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-brand-primary px-xl py-md text-label-sm font-semibold text-on-brand shadow-sm transition-colors hover:bg-brand-hover"
              >
                <span>Retour à la connexion</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSentMessage(null)}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
              >
                Utiliser une autre adresse e-mail
              </button>
            </div>
          </div>
        ) : (
          <ForgotPasswordForm
            initialEmail={initialEmail}
            onSuccess={(message, email) => {
              setSubmittedEmail(email)
              setSentMessage(message)
              showToast(message, "success")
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
