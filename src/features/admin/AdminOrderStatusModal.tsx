import { useEffect, useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  Info,
  Loader2,
  ShieldAlert,
  X,
} from "lucide-react"

import { formatPrice } from "@/features/catalog/catalog.utils"
import type { AdminOrderManualChange, AdminOrderStatus } from "./types"

export type AdminOrderStatusValue = AdminOrderStatus

export const ADMIN_ORDER_STATUS_LABELS: Record<AdminOrderStatusValue, string> = {
  paid: "Payée",
  pending: "En attente",
  cancelled: "Expirée / Annulée",
  refunded: "Remboursée",
}

export const ADMIN_ORDER_STATUS_OPTIONS: Array<{
  value: AdminOrderStatusValue
  label: string
}> = [
  { value: "pending", label: "En attente" },
  { value: "cancelled", label: "Expirée / Annulée" },
  { value: "refunded", label: "Remboursée" },
  { value: "paid", label: "Payée (paiement reçu autrement)" },
]

export function getOrderStatusLabel(status: AdminOrderStatusValue): string {
  return ADMIN_ORDER_STATUS_LABELS[status] ?? status
}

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

export function getOrderStatusChangeConfirmation(
  from: AdminOrderStatusValue,
  to: AdminOrderStatusValue,
): {
  tone: "danger" | "warning" | "info"
  requiresCheckbox: boolean
  message: string
} {
  if (isExceptionalPaidOverride(from, to)) {
    return {
      tone: "danger",
      requiresCheckbox: true,
      message:
        "Le client recevra le livre dans sa bibliothèque, sans paiement FedaPay. À utiliser seulement pour un paiement reçu autrement.",
    }
  }
  if (from === "paid" && (to === "refunded" || to === "cancelled")) {
    return {
      tone: "warning",
      requiresCheckbox: false,
      message: "Le client perdra l'accès au livre.",
    }
  }
  return {
    tone: "info",
    requiresCheckbox: false,
    message: "Confirmer le changement de statut ?",
  }
}

function normalizeUtcIsoString(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return trimmed
  // Si aucune info de fuseau horaire (Z ou +HH:MM / -HH:MM), traiter comme UTC
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed)) {
    return trimmed
  }
  return `${trimmed}Z`
}

/**
 * Formate une date ISO UTC en heure locale de Lomé (Africa/Lome, GMT+0).
 */
export function formatLomeDateTime(isoUtc: string): string {
  const date = new Date(normalizeUtcIsoString(isoUtc))
  if (Number.isNaN(date.getTime())) return isoUtc

  const datePart = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Lome",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)

  const timePart = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Africa/Lome",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)

  return `${datePart} à ${timePart}`
}

export function formatManualChangeLabel(
  manualChange?: AdminOrderManualChange | null,
): string | null {
  if (!manualChange?.by || !manualChange?.at) return null
  return `Modifié par ${manualChange.by} le ${formatLomeDateTime(manualChange.at)}`
}

type AdminOrderStatusModalProps = {
  order: {
    id: string
    customer: string
    email?: string
    total: number
    status: AdminOrderStatusValue
    manualChange?: AdminOrderManualChange | null
  } | null
  onClose: () => void
  onConfirm: (orderId: string, nextStatus: AdminOrderStatusValue) => Promise<void>
}

/**
 * Fenêtre de confirmation contrôlée pour modifier manuellement le statut
 * d'une commande côté administration. Affiche l'ancien et le nouveau statut
 * avec le message d'avertissement adapté avant toute validation.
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
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!order) return
    setNextStatus(order.status)
    setExceptionalConfirmed(false)
    setSubmitting(false)
    setError(null)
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
  const confirmation = getOrderStatusChangeConfirmation(order.status, nextStatus)
  const needsExceptionalCheck = confirmation.requiresCheckbox
  const canSubmit =
    !submitting && !unchanged && (!needsExceptionalCheck || exceptionalConfirmed)
  const manualChangeText = formatManualChangeLabel(order.manualChange)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    setError(null)
    setSubmitting(true)
    try {
      await onConfirm(order.id, nextStatus)
      onClose()
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Impossible de modifier le statut de cette commande."
      setError(message)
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
        className="relative flex max-h-[92dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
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
            {manualChangeText && (
              <p className="mt-xs text-[11px] text-text-tertiary">
                {manualChangeText}
              </p>
            )}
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
                  setError(null)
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

            {!unchanged && (
              <div className="flex flex-col gap-md">
                {/* Récapitulatif explicite ancien statut -> nouveau statut */}
                <div className="flex flex-wrap items-center justify-center gap-sm rounded-corner-md border border-border-secondary bg-surface-secondary-bg px-lg py-md text-label-sm">
                  <span className="font-medium text-text-secondary">
                    {getOrderStatusLabel(order.status)}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-text-tertiary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-text-primary">
                    {getOrderStatusLabel(nextStatus)}
                  </span>
                </div>

                {confirmation.tone === "danger" ? (
                  <div
                    className="flex flex-col gap-md rounded-corner-lg border border-danger/30 bg-state-error-bg p-lg"
                    role="alert"
                  >
                    <div className="flex items-start gap-sm text-danger">
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0"
                        aria-hidden="true"
                      />
                      <p className="text-label-sm font-medium leading-relaxed text-text-primary">
                        {confirmation.message}
                      </p>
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
                        Je confirme qu’un paiement a été reçu autrement et je
                        souhaite passer cette commande en « Payée ».
                      </span>
                    </label>
                  </div>
                ) : confirmation.tone === "warning" ? (
                  <div
                    className="flex items-start gap-sm rounded-corner-lg border border-amber-300 bg-amber-50 p-lg text-label-sm text-amber-950"
                    role="alert"
                  >
                    <ShieldAlert
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <p className="font-medium leading-relaxed">
                      {confirmation.message}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-sm rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-lg text-label-sm text-text-secondary">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                      aria-hidden="true"
                    />
                    <p className="font-medium text-text-primary">
                      {confirmation.message}
                    </p>
                  </div>
                )}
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
                confirmation.tone === "danger" || confirmation.tone === "warning"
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
                  : "Confirmer le changement"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
