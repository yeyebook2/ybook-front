import { useEffect, useRef, useState } from "react"
import { AlertTriangle, Eye, EyeOff, Loader2, Trash2, X } from "lucide-react"

import type { ToastVariant } from "@/components/ui/Toast"
import {
  DELETE_ACCOUNT_CONFIRMATION_WORD,
} from "@/features/auth/auth.api"
import type { DeleteAccountPayload } from "@/features/auth/types"

type DeleteAccountSectionProps = {
  onDeleteAccount: (payload: DeleteAccountPayload) => Promise<void>
  onToast: (message: string, variant?: ToastVariant) => void
}

/**
 * Zone de suppression définitive du compte lecteur (DELETE /api/v1/auth/me),
 * placée tout en bas de Mon profil, séparée des réglages courants et masquée
 * pour les comptes administrateurs.
 */
export function DeleteAccountSection({
  onDeleteAccount,
  onToast,
}: DeleteAccountSectionProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const triggerButtonRef = useRef<HTMLButtonElement>(null)
  const passwordInputRef = useRef<HTMLInputElement>(null)
  const wasOpenRef = useRef(false)

  const isConfirmationExact = confirmation === DELETE_ACCOUNT_CONFIRMATION_WORD
  const canSubmit = !loading && isConfirmationExact && password.length > 0

  useEffect(() => {
    if (modalOpen) {
      wasOpenRef.current = true
      passwordInputRef.current?.focus()
      return
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false
      triggerButtonRef.current?.focus()
    }
  }, [modalOpen])

  useEffect(() => {
    if (!modalOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        setModalOpen(false)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [modalOpen, loading])

  const openModal = () => {
    setPassword("")
    setShowPassword(false)
    setConfirmation("")
    setError(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    if (loading) return
    setModalOpen(false)
    setPassword("")
    setConfirmation("")
    setError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return

    setError(null)
    setLoading(true)
    try {
      await onDeleteAccount({
        password,
        confirmation,
      })
      setModalOpen(false)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Impossible de supprimer votre compte pour le moment."
      setError(message)
      onToast(message, "error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="mt-lg border-t border-border-secondary pt-2xl">
        <div
          className="rounded-corner-xl border border-danger/20 bg-surface-bg p-lg sm:p-2xl"
          aria-labelledby="delete-account-title"
        >
          <div className="flex flex-col items-start gap-lg sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-xs">
              <h3
                id="delete-account-title"
                className="font-serif text-heading font-bold text-text-primary"
              >
                Supprimer mon compte
              </h3>
              <p className="max-w-[56ch] text-label-sm text-text-secondary">
                Efface définitivement vos informations personnelles et met fin à
                l’accès à votre bibliothèque YéYéBook.
              </p>
            </div>

            <button
              ref={triggerButtonRef}
              type="button"
              onClick={openModal}
              className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-sm rounded-corner-md border border-danger/35 bg-transparent px-lg py-md text-label-sm font-semibold text-danger transition-colors hover:border-danger hover:bg-state-error-bg sm:w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Supprimer mon compte</span>
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#100908]/60 p-md backdrop-blur-sm animate-fade sm:p-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
          aria-describedby="delete-account-modal-desc"
          onClick={closeModal}
        >
          <div
            className="relative flex max-h-[92dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-md border-b border-border-secondary bg-state-error-bg/70 p-lg sm:p-xl">
              <div className="flex items-center gap-md">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-corner-full bg-danger/10 text-danger">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3
                  id="delete-account-modal-title"
                  className="font-serif text-[20px] font-bold leading-snug text-text-primary"
                >
                  Supprimer votre compte ?
                </h3>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={closeModal}
                aria-label="Fermer"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col overflow-y-auto"
              noValidate
            >
              <div className="flex flex-col gap-lg p-lg sm:p-2xl">
                <p
                  id="delete-account-modal-desc"
                  className="rounded-corner-md border border-danger/20 bg-state-error-bg p-md text-label-sm leading-relaxed text-text-primary"
                >
                  Cette action est définitive. Vos informations personnelles
                  seront effacées et vous perdrez l&apos;accès à vos livres
                  achetés.
                </p>

                {error && (
                  <div
                    className="rounded-corner-md border border-danger/30 bg-state-error-bg p-md text-label-sm font-medium text-danger"
                    role="alert"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="delete-account-password"
                    className="mb-xs block text-label-sm font-medium text-text-secondary"
                  >
                    Mot de passe actuel
                  </label>
                  <div className="relative">
                    <input
                      ref={passwordInputRef}
                      id="delete-account-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      disabled={loading}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        if (error) setError(null)
                      }}
                      placeholder="Saisissez votre mot de passe"
                      className="w-full rounded-corner-md border border-border-secondary bg-surface-secondary-bg py-md pl-lg pr-11 text-label-sm text-text-primary focus:border-danger focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                      className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-corner-full text-text-tertiary transition-colors hover:bg-surface-hover hover:text-text-primary"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="delete-account-confirmation"
                    className="mb-xs block text-label-sm font-medium text-text-secondary"
                  >
                    Tapez{" "}
                    <span className="font-mono font-bold text-danger">
                      {DELETE_ACCOUNT_CONFIRMATION_WORD}
                    </span>{" "}
                    pour confirmer
                  </label>
                  <input
                    id="delete-account-confirmation"
                    name="confirmation"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    required
                    disabled={loading}
                    value={confirmation}
                    onChange={(event) => {
                      setConfirmation(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={DELETE_ACCOUNT_CONFIRMATION_WORD}
                    className="w-full rounded-corner-md border border-border-secondary bg-surface-secondary-bg px-lg py-md font-mono text-label-sm text-text-primary focus:border-danger focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-sm border-t border-border-secondary bg-surface-secondary-bg/40 p-lg sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={closeModal}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-md text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-danger px-xl py-md text-label-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Supprimer définitivement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
