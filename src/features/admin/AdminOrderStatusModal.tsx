import { useEffect, useState } from "react"
import { AlertTriangle, Loader2, ShieldAlert, X } from "lucide-react"

import { formatPrice } from "@/features/catalog/catalog.utils"

export type AdminOrderStatusValue = "paid" | "pending" | "refunded" | "cancelled"

export const ADMIN_ORDER_STATUS_OPTIONS: Array<{
  value: AdminOrderStatusValue
  label: string
}> = [
  { value: "pending", label: "En attente" },
  { value: "cancelled", label: "Expirée / Annulée" },
  { value: "refunded", label: "Remboursée" },
  { value: "paid", label: "Payée (cas exceptionnel)" },
]

export function getOrderItemsAccessSummary(status: AdminOrderStatusValue): {
  label: string
  toneClass: string
} {
  switch (status) {
    case "paid":
      return {
        label: "Accès bibliothèque actif",
        toneClass: "text-emerald-700",
      }
    case "pending":
      return {
        label: "En attente de paiement · aucun accès",
        toneClass: "text-amber-700",
      }
    case "refunded":
      return {
        label: "Remboursée · accès révoqué",
        toneClass: "text-danger",
      }
    case "cancelled":
    default:
      return {
        label: "Expirée / annulée · aucun accès",
        toneClass: "text-text-tertiary",
      }
  }
}

export function isExceptionalPaidOverride(
  currentStatus: AdminOrderStatusValue,
  nextStatus: AdminOrderStatusValue,
): boolean {
  return currentStatus !== "paid" && nextStatus === "paid"
}

type AdminOrderStatusModalProps = {
  order: {
    id: string
    customer: string
    email?: string
    total: number
    status: AdminOrderStatusValue
  } | null
  onClose: () => void
  onConfirm: (orderId: string, nextStatus: AdminOrderStatusValue) => Promise<void>
}

/**
 * Fenêtre de confirmation contrôlée pour modifier manuellement le statut
 * d'une commande côté administration. Empêche tout passage accidentel en
 * « Payée » sans confirmation explicite d'un cas exceptionnel.
 */
export function AdminOrderStatusModal({
  order,
  onClose,
  onConfirm,
}: AdminOrderStatusModalProps) {
  const [nextStatus, setNextStatus] = useState<AdminOrderStatusValue>(
    order?.status ?? "pending",
  )
  const [exceptionalConfirmed, setExceptionalConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!order) return
    setNextStatus(order.status)
    setExceptionalConfirmed(false)
    setSubmitting(false)
  }, [order])

  useEffect(() => {
    if (!order) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [order, submitting, onClose])

  if (!order) return null

  const unchanged = nextStatus === order.status
  const needsExceptionalCheck = isExceptionalPaidOverride(
    order.status,
    nextStatus,
  )
  const revokesAccess =
    order.status === "paid" &&
    (nextStatus === "cancelled" || nextStatus === "refunded")
  const canSubmit =
    !submitting && !unchanged && (!needsExceptionalCheck || exceptionalConfirmed)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    try {
      await onConfirm(order.id, nextStatus)
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100908]/60 p-md backdrop-blur-sm animate-fade sm:p-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-status-modal-title"
      onClick={() => {
        if (!submitting) onClose()
      }}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-md border-b border-border-secondary bg-surface-secondary-bg/60 p-lg sm:p-xl">
          <div>
            <h3
              id="admin-order-status-modal-title"
              className="font-serif text-[20px] font-bold text-text-primary"
            >
              Modifier le statut de la commande
            </h3>
            <p className="mt-xs text-video-title text-text-secondary">
              Réf.{" "}
              <span className="font-mono font-semibold text-text-primary">
                {order.id.slice(0, 8).toUpperCase()}
              </span>{" "}
              · {order.customer} · {formatPrice(order.total)}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col overflow-y-auto">
          <div className="flex flex-col gap-lg p-lg sm:p-2xl">
            <div>
              <label
                htmlFor="admin-order-next-status"
                className="mb-xs block text-label-sm font-medium text-text-secondary"
              >
                Nouveau statut
              </label>
              <select
                id="admin-order-next-status"
                value={nextStatus}
                disabled={submitting}
                onChange={(event) => {
                  setNextStatus(event.target.value as AdminOrderStatusValue)
                  setExceptionalConfirmed(false)
                }}
                className="w-full cursor-pointer rounded-corner-md border border-border-secondary bg-surface-secondary-bg px-lg py-md text-label-sm font-medium text-text-primary focus:border-brand-primary focus:outline-none"
              >
                {ADMIN_ORDER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {needsExceptionalCheck && (
              <div
                className="flex flex-col gap-md rounded-corner-lg border border-danger/30 bg-state-error-bg p-lg"
                role="alert"
              >
                <div className="flex items-start gap-sm text-danger">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-xs text-label-sm">
                    <p className="font-semibold">
                      Validation manuelle réservée aux cas exceptionnels
                    </p>
                    <p className="text-text-secondary">
                      Passer cette commande en « Payée » accordera immédiatement
                      l’accès aux e-books dans la bibliothèque du client sans
                      confirmation automatique de paiement FedaPay.
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-sm text-label-sm text-text-primary">
                  <input
                    type="checkbox"
                    checked={exceptionalConfirmed}
                    disabled={submitting}
                    onChange={(event) =>
                      setExceptionalConfirmed(event.target.checked)
                    }
                    className="mt-1 h-4 w-4 accent-[#c13f4e]"
                  />
                  <span>
                    Je confirme qu’il s’agit d’un cas exceptionnel et que le
                    règlement du client a été vérifié.
                  </span>
                </label>
              </div>
            )}

            {revokesAccess && (
              <div
                className="flex items-start gap-sm rounded-corner-lg border border-amber-300 bg-amber-50 p-lg text-label-sm text-amber-950"
                role="alert"
              >
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <p>
                  Le client perdra immédiatement l’accès à ses livres numériques
                  liés à cette commande.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-sm border-t border-border-secondary bg-surface-secondary-bg/40 p-lg sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="inline-flex w-full cursor-pointer items-center justify-center rounded-corner-md border border-border-primary bg-surface-bg px-xl py-md text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:opacity-50 sm:w-auto"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className={`inline-flex w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md px-xl py-md text-label-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto ${
                needsExceptionalCheck || revokesAccess
                  ? "bg-danger"
                  : "bg-brand-primary"
              }`}
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {needsExceptionalCheck
                  ? "Confirmer en Payée"
                  : "Enregistrer le statut"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
