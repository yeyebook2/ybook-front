import { useEffect, useState } from "react"

import { ApiError } from "@/lib/api-errors"

import { resetPassword } from "../auth.api"
import {
  hasFieldErrors,
  PASSWORD_RESET_MAX_LENGTH,
  PASSWORD_RESET_MIN_LENGTH,
  validateResetPassword,
} from "../auth.validation"
import type { FieldErrors, ResetPasswordFormValues } from "../types"
import { AuthSubmitButton } from "./AuthSubmitButton"
import { PasswordField } from "./PasswordField"

type ResetPasswordFormProps = {
  token: string
  onSuccess: (message: string) => void
  onInvalidToken: (message: string) => void
  onError: (message: string) => void
}

const initialValues: ResetPasswordFormValues = {
  newPassword: "",
  confirmPassword: "",
}

function formatCooldown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins > 0) {
    return `Réessayez dans ${mins}m ${secs < 10 ? "0" : ""}${secs}s`
  }
  return `Réessayez dans ${secs}s`
}

export function ResetPasswordForm({
  token,
  onSuccess,
  onInvalidToken,
  onError,
}: ResetPasswordFormProps) {
  const [values, setValues] = useState<ResetPasswordFormValues>(initialValues)
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordFormValues>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownSeconds])

  const updateField = <K extends keyof ResetPasswordFormValues>(
    field: K,
    value: ResetPasswordFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    if (submitError) setSubmitError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (loading || cooldownSeconds > 0) return

    setSubmitError(null)
    const nextErrors = validateResetPassword(values)
    setErrors(nextErrors)
    if (hasFieldErrors(nextErrors)) {
      return
    }

    setLoading(true)
    try {
      const response = await resetPassword({
        token,
        new_password: values.newPassword,
      })
      onSuccess(response.message)
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.code === "INVALID_RESET_TOKEN") {
          onInvalidToken(error.message)
          return
        }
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
            : "Impossible de réinitialiser votre mot de passe pour le moment."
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

      <div className="flex flex-col gap-lg">
        <PasswordField
          id="auth-reset-new-password"
          name="newPassword"
          label="Nouveau mot de passe"
          value={values.newPassword}
          onChange={(value) => updateField("newPassword", value)}
          error={errors.newPassword}
          hint={`Entre ${PASSWORD_RESET_MIN_LENGTH} et ${PASSWORD_RESET_MAX_LENGTH} caractères.`}
          placeholder="Au moins 8 caractères"
          maxLength={PASSWORD_RESET_MAX_LENGTH}
          disabled={loading}
          autoComplete="new-password"
        />
        <PasswordField
          id="auth-reset-confirm-password"
          name="confirmPassword"
          label="Confirmer le nouveau mot de passe"
          value={values.confirmPassword}
          onChange={(value) => updateField("confirmPassword", value)}
          error={errors.confirmPassword}
          placeholder="Répétez le nouveau mot de passe"
          maxLength={PASSWORD_RESET_MAX_LENGTH}
          disabled={loading}
          autoComplete="new-password"
        />
      </div>

      <p className="text-video-title leading-relaxed text-text-tertiary">
        Par sécurité, la réinitialisation du mot de passe déconnecte
        automatiquement tous vos appareils.
      </p>

      <AuthSubmitButton loading={loading} disabled={cooldownSeconds > 0}>
        {cooldownSeconds > 0
          ? formatCooldown(cooldownSeconds)
          : "Réinitialiser mon mot de passe"}
      </AuthSubmitButton>
    </form>
  )
}
