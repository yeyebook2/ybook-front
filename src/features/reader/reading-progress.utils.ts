export const FINISHED_PROGRESS_THRESHOLD = 99
export const PROGRESS_SAVE_THROTTLE_MS = 3000

export function isBookCompleted(
  readingStatus?: string | null,
  progressPercent?: number | null,
): boolean {
  if (readingStatus === "finished") return true
  if (
    typeof progressPercent === "number" &&
    Number.isFinite(progressPercent) &&
    progressPercent >= FINISHED_PROGRESS_THRESHOLD
  ) {
    return true
  }
  return false
}

export function getLibraryCardProgressState(book: {
  reading_status?: string | null
  progress_percent?: number | null
}) {
  const readingStatus = book.reading_status
  const progressPct =
    book.progress_percent !== undefined && book.progress_percent !== null
      ? Number(book.progress_percent)
      : undefined

  const completed = isBookCompleted(readingStatus, progressPct)
  const started =
    !completed &&
    (readingStatus === "reading" ||
      (progressPct !== undefined && Number.isFinite(progressPct) && progressPct > 0))
  const pct =
    progressPct !== undefined && Number.isFinite(progressPct)
      ? Math.min(100, Math.max(0, Math.round(progressPct)))
      : 0

  const buttonLabel = completed
    ? "Relire"
    : started
      ? "Continuer la lecture"
      : "Commencer la lecture"

  const badgeLabel = completed ? "Terminé" : started ? `Lu à ${pct} %` : null

  return { completed, started, pct, buttonLabel, badgeLabel }
}

export function buildReaderUrl(
  slug: string,
  options?: { restart?: boolean },
): string {
  const basePath = `/reader/${slug}`
  return options?.restart ? `${basePath}?restart=1` : basePath
}

export function shouldRestartFromSearchParam(
  restartParam?: string | string[] | null,
): boolean {
  const value = Array.isArray(restartParam) ? restartParam[0] : restartParam
  return value === "1" || value === "true"
}

export type PersistProgressCheckParams = {
  locationsReady: boolean
  isInitialRelocate: boolean
  percent: number
  initialSavedPercent: number | null
  startFromBeginning: boolean
  cfi: string
  lastSavedCfi: string
  nowMs: number
  lastSavedTimeMs: number
  throttleMs?: number
}

/**
 * Détermine si un événement `relocated` doit déclencher un PUT /library/{id}/progress.
 * - Attend la fin de `book.locations.generate()` et ignore le `relocated` d'ouverture initiale.
 * - En reprise normale (`startFromBeginning = false`), bloque un 0 % parasite si une progression > 0 existait (GAP-04).
 * - En mode « Relire » (`startFromBeginning = true`), autorise la sauvegarde normale dès la première navigation.
 */
export function shouldPersistReadingProgress({
  locationsReady,
  isInitialRelocate,
  percent,
  initialSavedPercent,
  startFromBeginning,
  cfi,
  lastSavedCfi,
  nowMs,
  lastSavedTimeMs,
  throttleMs = PROGRESS_SAVE_THROTTLE_MS,
}: PersistProgressCheckParams): boolean {
  if (!cfi || !locationsReady || isInitialRelocate) {
    return false
  }

  if (
    !startFromBeginning &&
    percent === 0 &&
    initialSavedPercent !== null &&
    initialSavedPercent > 0
  ) {
    return false
  }

  return lastSavedCfi !== cfi && nowMs - lastSavedTimeMs > throttleMs
}
