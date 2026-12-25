const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
}

/**
 * Échappe strictement les caractères HTML spéciaux afin d'empêcher toute
 * injection XSS lorsqu'une chaîne dynamique est rendue dans un document HTML.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return ""
  return String(value).replace(/[&<>"'`]/g, (char) => HTML_ESCAPE_MAP[char] ?? char)
}

/**
 * Vérifie qu'une URL de redirection externe (ex. passerelle de paiement FedaPay)
 * utilise un protocole sûr (`https:`) et rejette toute injection (`javascript:`,
 * `data:`, `vbscript:`, URL relative ambiguë ou HTTP non chiffré en production).
 */
export function isSafeExternalPaymentUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== "string") return false
  const trimmed = rawUrl.trim()
  if (!trimmed) return false

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === "https:") {
      return Boolean(parsed.hostname)
    }
    if (
      parsed.protocol === "http:" &&
      process.env.NODE_ENV !== "production" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true
    }
    return false
  } catch {
    return false
  }
}
