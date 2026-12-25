import { describe, it, expect } from "vitest"
import {
  getOrderItemsAccessSummary,
  isExceptionalPaidOverride,
} from "@/features/admin/AdminOrderStatusModal"

describe("ADMIN : Garde-fous sur les statuts et l'accès des commandes", () => {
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
})
