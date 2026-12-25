import { useEffect } from "react"
import Link from "next/link"
import { X } from "lucide-react"

import {
  LEGAL_DOCUMENTS,
  type LegalDocumentKey,
} from "@/features/legal/legal-content"

export type LegalModalType = LegalDocumentKey

type LegalModalProps = {
  type: LegalModalType | null
  onClose: () => void
}

export function LegalModal({ type, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!type) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [type, onClose])

  if (!type) return null
  const current = LEGAL_DOCUMENTS[type]
  if (!current) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#100908]/60 p-md backdrop-blur-sm animate-fade sm:p-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[88dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-corner-xl border border-border-secondary bg-surface-bg shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-md border-b border-border-secondary bg-surface-secondary-bg/60 p-lg sm:p-xl">
          <div>
            <h3
              id="legal-modal-title"
              className="font-serif text-[22px] font-bold text-text-primary"
            >
              {current.title}
            </h3>
            <p className="mt-xs text-label-sm text-text-secondary">
              {current.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-lg sm:p-2xl">
          {current.renderContent()}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-sm border-t border-border-secondary bg-surface-secondary-bg/30 p-lg">
          <Link
            href={current.slug}
            onClick={onClose}
            className="text-label-sm font-medium text-brand-primary hover:underline"
          >
            Ouvrir la page dédiée
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer rounded-corner-md bg-brand-primary px-xl py-sm text-label-sm font-semibold text-on-brand transition-colors hover:bg-brand-hover"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  )
}
