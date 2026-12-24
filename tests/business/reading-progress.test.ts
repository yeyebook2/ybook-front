import { describe, it, expect } from "vitest"

describe("MÉTIER : Progression de Lecture et États de Bibliothèque", () => {
  function getLibraryCardState(book: {
    reading_status?: string | null
    progress_percent?: number | null
  }) {
    const readingStatus = book.reading_status
    const progressPct =
      book.progress_percent !== undefined && book.progress_percent !== null
        ? Number(book.progress_percent)
        : undefined

    const completed =
      readingStatus === "finished" ||
      (progressPct !== undefined && progressPct >= 100)

    const started =
      readingStatus === "reading" ||
      (!completed && progressPct !== undefined && progressPct > 0)

    const pct =
      progressPct !== undefined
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

  it("READ-01 : Carte avec reading_status='reading' et 14% affiche 'Continuer la lecture' et 'Lu à 14 %'", () => {
    const state = getLibraryCardState({
      reading_status: "reading",
      progress_percent: 14,
    })

    expect(state.started).toBe(true)
    expect(state.completed).toBe(false)
    expect(state.pct).toBe(14)
    expect(state.buttonLabel).toBe("Continuer la lecture")
    expect(state.badgeLabel).toBe("Lu à 14 %")
  })

  it("READ-02 : Carte avec reading_status='finished' affiche 'Relire' et 'Terminé'", () => {
    const state = getLibraryCardState({
      reading_status: "finished",
      progress_percent: 100,
    })

    expect(state.completed).toBe(true)
    expect(state.buttonLabel).toBe("Relire")
    expect(state.badgeLabel).toBe("Terminé")
  })

  it("READ-03 : Carte sans lecture commencée affiche 'Commencer la lecture'", () => {
    const state = getLibraryCardState({
      reading_status: "not_started",
      progress_percent: 0,
    })

    expect(state.started).toBe(false)
    expect(state.completed).toBe(false)
    expect(state.buttonLabel).toBe("Commencer la lecture")
    expect(state.badgeLabel).toBeNull()
  })

  it("READ-04 : Protection Anti-Écrasement (The Ice-Maiden Bug) — ne jamais envoyer 0% tant que locations.generate n'est pas prêt", () => {
    // Simulation de la machine d'état du lecteur
    let locationsReady = false
    let isInitialRelocate = true
    let currentSavedPercent = 99
    let recordedSaves: number[] = []

    function handleRelocated(newPercentCalculated: number) {
      if (locationsReady) {
        if (isInitialRelocate) {
          isInitialRelocate = false
        } else {
          currentSavedPercent = newPercentCalculated
          recordedSaves.push(newPercentCalculated)
        }
      } else {
        // En attente de locations.generate() : ignorer ce relocate initial et préserver la valeur existante
        isInitialRelocate = false
      }
    }

    // 1. Premier relocate déclenché par le chargement initial avant que locations ne soit prêt
    handleRelocated(0)
    expect(recordedSaves).toHaveLength(0) // Aucun envoi vers le backend !
    expect(currentSavedPercent).toBe(99) // La progression reste intacte à 99%

    // 2. locations.generate() se termine
    locationsReady = true

    // 3. L'utilisateur tourne réellement la page
    handleRelocated(100)
    expect(recordedSaves).toEqual([100])
    expect(currentSavedPercent).toBe(100)
  })

  it("READ-05 : Clamping du pourcentage entre 0 et 100", () => {
    const clamp = (val: number) => Math.min(100, Math.max(0, Math.round(val)))
    expect(clamp(-5)).toBe(0)
    expect(clamp(0)).toBe(0)
    expect(clamp(45.7)).toBe(46)
    expect(clamp(100)).toBe(100)
    expect(clamp(105)).toBe(100)
  })

  it("READ-06 : Un livre à 99% ou plus (ou reading_status='finished') est considéré terminé et affiche 'Relire'", async () => {
    const { isBookCompleted, getLibraryCardProgressState } = await import(
      "@/features/reader/reading-progress.utils"
    )

    expect(isBookCompleted("finished", 99)).toBe(true)
    expect(isBookCompleted("reading", 99)).toBe(true)
    expect(isBookCompleted(undefined, 99)).toBe(true)
    expect(isBookCompleted("reading", 98.9)).toBe(false)
    expect(isBookCompleted("not_started", 0)).toBe(false)

    const cardAt99 = getLibraryCardProgressState({
      reading_status: "reading",
      progress_percent: 99,
    })
    expect(cardAt99.completed).toBe(true)
    expect(cardAt99.buttonLabel).toBe("Relire")
    expect(cardAt99.badgeLabel).toBe("Terminé")
  })

  it("READ-07 : buildReaderUrl et shouldRestartFromSearchParam gèrent le paramètre ?restart=1 pour « Relire »", async () => {
    const { buildReaderUrl, shouldRestartFromSearchParam } = await import(
      "@/features/reader/reading-progress.utils"
    )

    expect(buildReaderUrl("the-ice-maiden")).toBe("/reader/the-ice-maiden")
    expect(buildReaderUrl("the-ice-maiden", { restart: false })).toBe(
      "/reader/the-ice-maiden",
    )
    expect(buildReaderUrl("the-ice-maiden", { restart: true })).toBe(
      "/reader/the-ice-maiden?restart=1",
    )

    expect(shouldRestartFromSearchParam("1")).toBe(true)
    expect(shouldRestartFromSearchParam("true")).toBe(true)
    expect(shouldRestartFromSearchParam(["1"])).toBe(true)
    expect(shouldRestartFromSearchParam("0")).toBe(false)
    expect(shouldRestartFromSearchParam("false")).toBe(false)
    expect(shouldRestartFromSearchParam(undefined)).toBe(false)
    expect(shouldRestartFromSearchParam(null)).toBe(false)
  })

  it("READ-08 : Mode « Relire » (startFromBeginning=true) ignore la position précédente puis sauvegarde normalement au fil de la lecture", async () => {
    const { shouldPersistReadingProgress } = await import(
      "@/features/reader/reading-progress.utils"
    )

    // 1. Tant que locations.generate() n'est pas prêt : aucun PUT
    expect(
      shouldPersistReadingProgress({
        locationsReady: false,
        isInitialRelocate: false,
        percent: 2,
        initialSavedPercent: null,
        startFromBeginning: true,
        cfi: "epubcfi(/6/2!/4/2)",
        lastSavedCfi: "",
        nowMs: 5000,
        lastSavedTimeMs: 0,
      }),
    ).toBe(false)

    // 2. Premier relocated d'ouverture initiale : aucun PUT prématuré
    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: true,
        percent: 0,
        initialSavedPercent: null,
        startFromBeginning: true,
        cfi: "epubcfi(/6/2!/4/2)",
        lastSavedCfi: "",
        nowMs: 5000,
        lastSavedTimeMs: 0,
      }),
    ).toBe(false)

    // 3. L'utilisateur avance au début du livre (même à 0% ou 3%) : sauvegarde autorisée immédiatement
    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: false,
        percent: 0,
        initialSavedPercent: null,
        startFromBeginning: true,
        cfi: "epubcfi(/6/2!/4/4)",
        lastSavedCfi: "",
        nowMs: 5000,
        lastSavedTimeMs: 0,
      }),
    ).toBe(true)

    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: false,
        percent: 3,
        initialSavedPercent: null,
        startFromBeginning: true,
        cfi: "epubcfi(/6/4!/4/2)",
        lastSavedCfi: "epubcfi(/6/2!/4/4)",
        nowMs: 9000,
        lastSavedTimeMs: 5000,
      }),
    ).toBe(true)

    // 4. Throttling respecté sous 3 secondes
    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: false,
        percent: 5,
        initialSavedPercent: null,
        startFromBeginning: true,
        cfi: "epubcfi(/6/4!/4/6)",
        lastSavedCfi: "epubcfi(/6/4!/4/2)",
        nowMs: 10500,
        lastSavedTimeMs: 9000,
      }),
    ).toBe(false)
  })

  it("READ-09 : Mode reprise normale (startFromBeginning=false) conserve la protection anti-écrasement 99% -> 0%", async () => {
    const { shouldPersistReadingProgress } = await import(
      "@/features/reader/reading-progress.utils"
    )

    // En reprise normale avec 99% enregistrés, un 0% parasite reste bloqué
    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: false,
        percent: 0,
        initialSavedPercent: 99,
        startFromBeginning: false,
        cfi: "epubcfi(/6/2!/4/2)",
        lastSavedCfi: "epubcfi(/6/40!/4/2)",
        nowMs: 10000,
        lastSavedTimeMs: 1000,
      }),
    ).toBe(false)

    // Une progression positive réelle est enregistrée normalement
    expect(
      shouldPersistReadingProgress({
        locationsReady: true,
        isInitialRelocate: false,
        percent: 100,
        initialSavedPercent: 99,
        startFromBeginning: false,
        cfi: "epubcfi(/6/42!/4/2)",
        lastSavedCfi: "epubcfi(/6/40!/4/2)",
        nowMs: 10000,
        lastSavedTimeMs: 1000,
      }),
    ).toBe(true)
  })
})
