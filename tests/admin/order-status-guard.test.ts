import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import {
  formatLomeDateTime,
  formatManualChangeLabel,
  getOrderItemsAccessSummary,
  getOrderStatusChangeConfirmation,
  isExceptionalPaidOverride,
} from "@/features/admin/AdminOrderStatusModal"

describe("ADMIN : Garde-fous, confirmation, suivi manual_change et STATUS_UNCHANGED", () => {
  const originalFetch = globalThis.fetch
  const originalEnv = process.env

  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_API_BASE_URL: "https://api.yeyebook.africa",
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    process.env = originalEnv
  })

  it("ADMIN-ORD-01 : n'affiche jamais un accès actif pour les commandes en attente, expirées/annulées ou remboursées", () => {
    const paid = getOrderItemsAccessSummary("paid")
    const pending = getOrderItemsAccessSummary("pending")
    const cancelled = getOrderItemsAccessSummary("cancelled")
    const refunded = getOrderItemsAccessSummary("refunded")

    expect(paid.label.toLowerCase()).toContain("accès")
    expect(paid.label.toLowerCase()).toContain("actif")

    expect(pending.label.toLowerCase()).toContain("aucun accès")
    expect(pending.label.toLowerCase()).not.toContain("prêt")

    expect(cancelled.label.toLowerCase()).toContain("aucun accès")
    expect(cancelled.label.toLowerCase()).not.toContain("prêt")

    expect(refunded.label.toLowerCase()).toContain("révoqué")
    expect(refunded.label.toLowerCase()).not.toContain("prêt")
  })

  it("ADMIN-ORD-02 : signale tout passage manuel vers 'paid' depuis un statut non payé comme cas exceptionnel", () => {
    expect(isExceptionalPaidOverride("pending", "paid")).toBe(true)
    expect(isExceptionalPaidOverride("cancelled", "paid")).toBe(true)
    expect(isExceptionalPaidOverride("refunded", "paid")).toBe(true)

    expect(isExceptionalPaidOverride("paid", "paid")).toBe(false)
    expect(isExceptionalPaidOverride("pending", "cancelled")).toBe(false)
    expect(isExceptionalPaidOverride("paid", "refunded")).toBe(false)
    expect(isExceptionalPaidOverride("paid", "cancelled")).toBe(false)
  })

  it("ADMIN-ORD-03 : retourne les messages de confirmation exacts selon l'ancien et le nouveau statut", () => {
    const toPaid = getOrderStatusChangeConfirmation("pending", "paid")
    expect(toPaid.tone).toBe("danger")
    expect(toPaid.requiresCheckbox).toBe(true)
    expect(toPaid.message).toBe(
      "Le client recevra le livre dans sa bibliothèque, sans paiement FedaPay. À utiliser seulement pour un paiement reçu autrement.",
    )

    const paidToRefunded = getOrderStatusChangeConfirmation("paid", "refunded")
    expect(paidToRefunded.tone).toBe("warning")
    expect(paidToRefunded.requiresCheckbox).toBe(false)
    expect(paidToRefunded.message).toBe("Le client perdra l'accès au livre.")

    const paidToCancelled = getOrderStatusChangeConfirmation("paid", "cancelled")
    expect(paidToCancelled.tone).toBe("warning")
    expect(paidToCancelled.message).toBe("Le client perdra l'accès au livre.")

    const pendingToCancelled = getOrderStatusChangeConfirmation("pending", "cancelled")
    expect(pendingToCancelled.tone).toBe("info")
    expect(pendingToCancelled.requiresCheckbox).toBe(false)
    expect(pendingToCancelled.message).toBe("Confirmer le changement de statut ?")

    const cancelledToPending = getOrderStatusChangeConfirmation("cancelled", "pending")
    expect(cancelledToPending.tone).toBe("info")
    expect(cancelledToPending.message).toBe("Confirmer le changement de statut ?")
  })

  it("ADMIN-ORD-04 : formate manual_change en heure de Lomé (Africa/Lome) et renvoie null si absent", () => {
    expect(formatManualChangeLabel(null)).toBeNull()
    expect(formatManualChangeLabel(undefined)).toBeNull()

    const formattedDate = formatLomeDateTime("2026-12-25T10:42:00Z")
    expect(formattedDate).toContain("25")
    expect(formattedDate).toContain("2026")
    expect(formattedDate).toContain("10:42")

    // Même heure sans le suffixe Z (interprété en UTC -> Lomé GMT+0)
    expect(formatLomeDateTime("2026-12-25T10:42:00")).toBe(formattedDate)

    const label = formatManualChangeLabel({
      by: "Issa Dowou",
      at: "2026-12-25T10:42:00Z",
      from: "pending",
      to: "paid",
    })
    expect(label).toBe(`Modifié par Issa Dowou le ${formattedDate}`)
  })

  it("ADMIN-ORD-05 : updateOrderStatusApi retourne manual_change et mappe 400 STATUS_UNCHANGED vers 'La commande a déjà ce statut.'", async () => {
    const { updateOrderStatusApi, ORDER_STATUS_UNCHANGED_MESSAGE } = await import(
      "@/features/admin/admin.api"
    )
    const { ApiError } = await import("@/lib/api-errors")

    // Cas 1 : succès avec manual_change renvoyé par le PATCH
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({
        success: true,
        status: "paid",
        manual_change: {
          by: "Issa Dowou",
          at: "2026-12-25T10:42:00Z",
          from: "pending",
          to: "paid",
        },
      }),
    } as unknown as Response)

    const res = await updateOrderStatusApi("ord-123", "paid")
    expect(res.manual_change).toEqual({
      by: "Issa Dowou",
      at: "2026-12-25T10:42:00Z",
      from: "pending",
      to: "paid",
    })

    // Cas 2 : 400 STATUS_UNCHANGED
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: new Headers(),
      json: async () => ({
        detail: { code: "STATUS_UNCHANGED", message: "Status is already paid" },
      }),
    } as unknown as Response)

    let caught: unknown
    try {
      await updateOrderStatusApi("ord-123", "paid")
    } catch (err) {
      caught = err
    }

    expect(caught).toBeInstanceOf(ApiError)
    expect((caught as InstanceType<typeof ApiError>).code).toBe("STATUS_UNCHANGED")
    expect((caught as InstanceType<typeof ApiError>).status).toBe(400)
    expect((caught as InstanceType<typeof ApiError>).message).toBe(
      ORDER_STATUS_UNCHANGED_MESSAGE,
    )
    expect(ORDER_STATUS_UNCHANGED_MESSAGE).toBe("La commande a déjà ce statut.")
  })
})
