import { useEffect, useRef, useState } from "react"
import { Loader2, LogOut, ShieldAlert, X } from "lucide-react"

import type { ToastVariant } from "@/components/ui/Toast"

type LogoutAllDevicesSectionProps = {
  onLogoutAll: () => Promise<void>
  onToast: (message: string, variant?: ToastVariant) => void
}

/**
 * Bloc « Sessions actives » de Mon profil permettant de révoquer toutes les
 * sessions du compte (y compris l'appareil courant) après confirmation explicite.
 */
export function LogoutAllDevicesSection({
  onLogoutAll,
  onToast,
}: LogoutAllDevicesSectionProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const triggerButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const wasConfirmOpenRef = useRef(false)

  useEffect(() => {
    if (confirmOpen) {
      wasConfirmOpenRef.current = true
      cancelButtonRef.current?.focus()
      return
    }

    if (wasConfirmOpenRef.current) {
      wasConfirmOpenRef.current = false
      triggerButtonRef.current?.focus()
    }
  }, [confirmOpen])

  useEffect(() => {
    if (!confirmOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        setConfirmOpen(false)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [confirmOpen, loading])

  const handleConfirm = async () => {
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      await onLogoutAll()
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Impossible de déconnecter vos appareils pour le moment."
      setError(message)
      setConfirmOpen(false)
      onToast(message, "error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div
        className="rounded-corner-xl border border-border-secondary bg-surface-bg p-lg shadow-sm sm:p-2xl"
        aria-labelledby="sessions-actives-title"
      >
        <div className="mb-xl flex items-center gap-md border-b border-border-secondary pb-lg">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-corner-full bg-state-error-bg text-danger">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h3
              id="sessions-actives-title"
              className="font-serif text-heading font-bold text-text-primary"
            >
              Sessions actives
            </h3>
            <p className="text-label-sm text-text-secondary">
              Déconnectez votre compte de tous les appareils (téléphone, tablette,
              autre ordinateur), y compris celui-ci.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="mb-lg rounded-corner-md border border-danger/25 bg-state-error-bg p-md text-label-sm text-danger"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col items-start gap-md sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[56ch] text-label-sm text-text-secondary">
            En cas d’oubli sur un appareil partagé ou de doute sur la sécurité de
            votre compte, fermez l’ensemble de vos sessions actives en une action.
          </p>
          <button
            ref={triggerButtonRef}
            type="button"
            disabled={loading}
            onClick={() => {
              setError(null)
              setConfirmOpen(true)
            }}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-sm rounded-corner-md border border-danger/40 bg-state-error-bg px-xl py-md text-label-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Se déconnecter de tous les appareils</span>
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#100908]/60 p-md backdrop-blur-sm animate-fade sm:p-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-all-modal-title"
          aria-describedby="logout-all-modal-desc"
          onClick={() => {
            if (!loading) setConfirmOpen(false)
          }}
        >
          <div
            className="relative flex w-full max-w-[480px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-md border-b border-border-secondary bg-surface-secondary-bg/60 p-xl">
              <div className="flex items-center gap-md">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-corner-full bg-state-error-bg text-danger">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3
                  id="logout-all-modal-title"
                  className="font-serif text-[20px] font-bold leading-snug text-text-primary"
                >
                  Se déconnecter de tous les appareils ?
                </h3>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-xl sm:p-2xl">
              <p
                id="logout-all-modal-desc"
                className="text-label-sm leading-relaxed text-text-secondary"
              >
                Toutes les sessions actives liées à votre compte (téléphone, autre
                ordinateur, autres navigateurs) seront immédiatement fermées, y
                compris celle en cours. Vous serez redirigé vers la page de
                connexion.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-sm border-t border-border-secondary bg-surface-secondary-bg/30 p-lg sm:flex-row sm:justify-end">
              <button
                ref={cancelButtonRef}
                type="button"
                disabled={loading}
                onClick={() => setConfirmOpen(false)}
                className="inline-flex cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-md text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleConfirm()}
                className="inline-flex cursor-pointer items-center justify-center gap-sm rounded-corner-md bg-danger px-xl py-md text-label-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Confirmer la déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
