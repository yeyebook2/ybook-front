import { useEffect, useState } from "react"
import { AlertCircle, Eye, EyeOff, Loader2, X } from "lucide-react"

import {
  getNextPublishStatus,
  getPublishToggleConfirmation,
  isAdminBookPublished,
} from "./admin-books.utils"

export type PublishModalBook = {
  id: string
  title: string
  status?: string | null
  published?: boolean | null
}

type AdminBookPublishModalProps = {
  book: PublishModalBook | null
  onClose: () => void
  onConfirm: (
    bookId: string,
    targetStatus: "published" | "draft",
    title: string,
  ) => Promise<void>
}

export function AdminBookPublishModal({
  book,
  onClose,
  onConfirm,
}: AdminBookPublishModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!book) return
    setSubmitting(false)
    setError(null)
  }, [book])

  useEffect(() => {
    if (!book) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [book, submitting, onClose])

  if (!book) return null

  const currentlyPublished = isAdminBookPublished(book)
  const targetStatus = getNextPublishStatus(book)
  const confirmationMessage = getPublishToggleConfirmation(targetStatus)
  const willPublish = targetStatus === "published"

  const handleConfirm = async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await onConfirm(book.id, targetStatus, book.title)
      onClose()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de modifier le statut de ce livre.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100908]/60 p-md backdrop-blur-sm animate-fade sm:p-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-book-publish-modal-title"
      onClick={() => {
        if (!submitting) onClose()
      }}
    >
      <div
        className="relative flex w-full max-w-[480px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-md border-b border-border-secondary bg-surface-secondary-bg/60 p-lg sm:p-xl">
          <div className="flex items-start gap-md min-w-0">
            <span
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-corner-md ${
                willPublish
                  ? "bg-emerald-500/15 text-emerald-700"
                  : "bg-brand-primary/10 text-brand-primary"
              }`}
            >
              {willPublish ? (
                <Eye className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h3
                id="admin-book-publish-modal-title"
                className="font-serif text-[20px] font-bold text-text-primary"
              >
                {willPublish ? "Publier le livre" : "Passer en brouillon"}
              </h3>
              <p className="mt-0.5 text-video-title text-text-secondary line-clamp-2">
                « {book.title} » · Statut actuel :{" "}
                <span className="font-semibold text-text-primary">
                  {currentlyPublished ? "Publié" : "Brouillon"}
                </span>
              </p>
            </div>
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

        <div className="flex flex-col gap-md p-lg sm:p-xl">
          <p className="text-label-sm leading-relaxed text-text-primary">
            {confirmationMessage}
          </p>

          {error && (
            <div
              className="flex items-start gap-sm rounded-corner-md border border-danger/30 bg-state-error-bg p-md text-label-sm font-medium text-danger"
              role="alert"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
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
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-sm rounded-corner-md px-xl py-md text-label-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
              willPublish ? "bg-emerald-600" : "bg-brand-primary"
            }`}
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {willPublish ? "Publier ce livre" : "Retirer du catalogue"}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
