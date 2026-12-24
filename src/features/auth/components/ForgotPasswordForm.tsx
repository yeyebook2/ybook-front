import { useEffect, useState } from "react"

import { ApiError } from "@/lib/api-errors"

import { forgotPassword } from "../auth.api"
import { hasFieldErrors, validateForgotPassword } from "../auth.validation"
import type { FieldErrors, ForgotPasswordFormValues } from "../types"
import { AuthSubmitButton } from "./AuthSubmitButton"
import { FormField } from "./FormField"

type ForgotPasswordFormProps = {
  initialEmail?: string
  onSuccess: (message: string, submittedEmail: string) => void
  onError: (message: string) => void
}

function formatCooldown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins > 0) {
    return `Réessayez dans ${mins}m ${secs < 10 ? "0" : ""}${secs}s`
  }
  return `Réessayez dans ${secs}s`
}

export function ForgotPasswordForm({
  initialEmail = "",
  onSuccess,
  onError,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(initialEmail)
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordFormValues>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail)
    }
  }, [initialEmail])

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownSeconds])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (loading || cooldownSeconds > 0) return

    setSubmitError(null)
    const nextErrors = validateForgotPassword({ email })
    setErrors(nextErrors)
    if (hasFieldErrors(nextErrors)) {
      return
    }

    const trimmedEmail = email.trim()
    setLoading(true)
    try {
      const message = await forgotPassword(trimmedEmail)
      onSuccess(message, trimmedEmail)
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (
          (error.status === 429 ||
            error.code === "AUTH_RATE_LIMITED" ||
            error.code === "TOO_MANY_REQUESTS") &&
          error.retryAfter &&
          error.retryAfter > 0
        ) {
          setCooldownSeconds(error.retryAfter)
        }
        setSubmitError(error.message)
        onError(error.message)
      } else {
        const fallback =
          error instanceof Error
            ? error.message
            : "Impossible d’envoyer la demande pour le moment."
        setSubmitError(fallback)
        onError(fallback)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="flex flex-col gap-xl" onSubmit={handleSubmit} noValidate>
      {submitError ? (
        <div
          role="alert"
          className="rounded-corner-md border border-danger/25 bg-state-error-bg p-md text-label-sm font-medium text-danger"
        >
          {submitError}
        </div>
      ) : null}

      <FormField
        id="auth-forgot-email"
        name="email"
        label="Adresse e-mail"
        type="email"
        placeholder="vous@exemple.com"
        value={email}
        disabled={loading}
        onChange={(event) => {
          setEmail(event.target.value)
          setErrors({})
          if (submitError) setSubmitError(null)
        }}
        error={errors.email}
        hint="Nous vous enverrons un lien valable 30 minutes pour choisir un nouveau mot de passe."
        autoComplete="email"
        inputMode="email"
      />

      <AuthSubmitButton loading={loading} disabled={cooldownSeconds > 0}>
        {cooldownSeconds > 0
          ? formatCooldown(cooldownSeconds)
          : "Envoyer le lien de réinitialisation"}
      </AuthSubmitButton>
    </form>
  )
}
