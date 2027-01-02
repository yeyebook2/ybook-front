import React, { useState, useRef, useEffect, useMemo, useCallback } from "react"
import {
  ArrowLeft,
  UploadCloud,
  BookOpen,
  BookText,
  Check,
  CheckCircle2,
  Trash2,
  Plus,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Info,
  Sparkles,
  Tag,
  RefreshCw,
} from "lucide-react"
import { Button } from "@figma/astraui"
import { ApiError } from "@/lib/api-errors"
import type { Book } from "@/features/catalog/types"
import type { AdminCategory } from "./types"
import {
  createAdminCategoryApi,
  getAdminBookByIdApi,
  getAdminCategoriesApi,
  uploadCoverApi,
  uploadEpubApi,
} from "./admin.api"
import {
  extractCategoryFromErrorDetails,
  findMatchingCategory,
  hasBookEpubFile,
  isAdminBookPublished,
  type BookSaveMeta,
} from "./admin-books.utils"

export const SUPPORTED_LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "en", label: "Anglais" },
]

export interface AdminBookEditorProps {
  book: Book | null
  existingBooks: Book[]
  defaultCategory?: string
  onCategoryUsed?: (categoryName: string) => void
  onClose: () => void
  onSave: (book: Book, meta: BookSaveMeta) => Promise<void> | void
}

export function AdminBookEditor({
  book,
  existingBooks,
  defaultCategory = "",
  onCategoryUsed,
  onClose,
  onSave,
}: AdminBookEditorProps) {
  const isEdit = Boolean(book)

  // Catégories chargées dynamiquement depuis GET /api/v1/admin/categories
  const [adminCategories, setAdminCategories] = useState<AdminCategory[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  // État du mini-formulaire d'ajout de nouvelle catégorie (POST /api/v1/admin/categories)
  const [isAddingCategory, setIsAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryDescription, setNewCategoryDescription] = useState("")
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [categoryFeedback, setCategoryFeedback] = useState<{
    tone: "success" | "warning" | "error"
    message: string
  } | null>(null)

  // Formulaire principal
  const [form, setForm] = useState({
    title: book?.title ?? "",
    subtitle: book?.subtitle ?? "",
    author: book?.author ?? "",
    category: book?.category ?? defaultCategory ?? "",
    price: book ? String(book.price) : "",
    pages: book ? (book.pages > 0 ? String(book.pages) : "") : "160",
    year:
      book && book.year
        ? String(book.year)
        : String(new Date().getFullYear()),
    language: book?.language ?? "fr",
    cover: book?.cover ?? "",
    description: book?.description ?? "",
    published: book ? isAdminBookPublished(book) : false,
  })

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const defaultCategoryRef = useRef(defaultCategory)
  defaultCategoryRef.current = defaultCategory

  const setField = (key: keyof typeof form, value: any) => {
    setSaveError(null)
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true)
    setCategoriesError(null)
    try {
      const items = await getAdminCategoriesApi()
      setAdminCategories(items)
      setForm((prev) => {
        if (prev.category.trim()) {
          const canonical = findMatchingCategory(items, prev.category)
          if (canonical && canonical.name !== prev.category) {
            return { ...prev, category: canonical.name }
          }
          return prev
        }
        const preferredName = defaultCategoryRef.current.trim()
        if (preferredName) {
          const preferred = findMatchingCategory(items, preferredName)
          if (preferred) return { ...prev, category: preferred.name }
        }
        if (items.length > 0) {
          return { ...prev, category: items[0].name }
        }
        return prev
      })
    } catch (err: unknown) {
      setCategoriesError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les catégories depuis le serveur.",
      )
    } finally {
      setCategoriesLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCategories()
  }, [loadCategories])

  // Gestion de la couverture
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDraggingCover, setIsDraggingCover] = useState(false)
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [useUrlMode, setUseUrlMode] = useState(false)

  const MAX_COVER_SIZE = 5 * 1024 * 1024 // 5 Mo
  const ALLOWED_COVER_TYPES = ["image/jpeg", "image/png", "image/webp"]

  const handleCoverFile = async (file: File) => {
    setCoverError(null)
    if (!ALLOWED_COVER_TYPES.includes(file.type)) {
      setCoverError("Format non supporté. Veuillez choisir une image JPG, PNG ou WEBP.")
      return
    }
    if (file.size > MAX_COVER_SIZE) {
      setCoverError("Le fichier est trop lourd (5 Mo maximum).")
      return
    }

    // Prévisualisation immédiate en local
    const reader = new FileReader()
    reader.onload = (e) => {
      const res = e.target?.result as string
      if (res) setField("cover", res)
    }
    reader.readAsDataURL(file)

    // Téléversement vers le serveur
    setCoverUploading(true)
    try {
      const res = await uploadCoverApi(file)
      if (res.url) {
        setField("cover", res.url)
      }
    } catch (err: any) {
      setCoverError(err?.message || "Échec du téléversement de la couverture.")
    } finally {
      setCoverUploading(false)
    }
  }

  // Gestion du fichier ePub : conserver l'existant si non remplacé en édition
  const epubInputRef = useRef<HTMLInputElement>(null)
  const [isDraggingEpub, setIsDraggingEpub] = useState(false)
  const [epubUploading, setEpubUploading] = useState(false)
  const [epubProgress, setEpubProgress] = useState(0)
  const [epubStatusText, setEpubStatusText] = useState("")
  const [epubError, setEpubError] = useState<string | null>(null)

  const [existingHasFile, setExistingHasFile] = useState<boolean>(() =>
    isEdit ? hasBookEpubFile(book) : false,
  )
  const [existingEpubFilename, setExistingEpubFilename] = useState<string>(
    () => book?.epub_filename?.trim() || "",
  )
  const [existingFileSize, setExistingFileSize] = useState<number | undefined>(
    () => book?.file_size,
  )

  const [epubReplaced, setEpubReplaced] = useState(false)
  const [epubFile, setEpubFile] = useState<{
    name: string
    size: string
    rawSize?: number
  } | null>(null)
  const [fileUrl, setFileUrl] = useState("")
  const [epubFilename, setEpubFilename] = useState("")
  const [epubSizeBytes, setEpubSizeBytes] = useState<number | undefined>(
    undefined,
  )

  // En mode édition, hydrater une seule fois les champs détaillés (epub_filename, subtitle, description…) si absents de la liste
  useEffect(() => {
    if (!isEdit || !book?.id) return
    let active = true
    void getAdminBookByIdApi(book.id).then((detail) => {
      if (!active || !detail) return
      if (hasBookEpubFile(detail)) {
        setExistingHasFile(true)
      }
      if (detail.epub_filename?.trim()) {
        setExistingEpubFilename(detail.epub_filename.trim())
      }
      if (typeof detail.file_size === "number" && detail.file_size > 0) {
        setExistingFileSize(detail.file_size)
      }
      setForm((prev) => ({
        ...prev,
        subtitle: prev.subtitle || detail.subtitle || "",
        description: prev.description || detail.description || "",
        pages:
          prev.pages ||
          (typeof detail.pages === "number" && detail.pages > 0
            ? String(detail.pages)
            : ""),
        year:
          prev.year ||
          (typeof detail.year === "number" && detail.year > 0
            ? String(detail.year)
            : prev.year),
        cover: prev.cover || detail.cover || "",
      }))
    })
    return () => {
      active = false
    }
  }, [isEdit, book?.id])

  const MAX_EPUB_SIZE = 50 * 1024 * 1024 // 50 Mo

  const handleEpubFile = async (file: File) => {
    setEpubError(null)
    if (!file.name.toLowerCase().endsWith(".epub")) {
      setEpubError("Le fichier doit être au format .epub standard.")
      return
    }
    if (file.size > MAX_EPUB_SIZE) {
      setEpubError("Le fichier ePub dépasse la taille maximale autorisée (50 Mo).")
      return
    }

    const humanSize =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} Mo`
        : `${Math.round(file.size / 1024)} Ko`

    setEpubUploading(true)
    setEpubProgress(10)
    setEpubStatusText("Préparation du transfert de l'ePub...")

    const progressTimer = setInterval(() => {
      setEpubProgress((p) => {
        if (p < 85) return p + Math.floor(Math.random() * 15) + 5
        return p
      })
    }, 250)

    try {
      setEpubStatusText("Envoi du fichier vers le serveur de stockage...")
      const res = await uploadEpubApi(file)
      clearInterval(progressTimer)
      setEpubProgress(100)
      setEpubStatusText("ePub téléversé et validé avec succès !")
      setEpubFile({
        name: res.filename || file.name,
        size: humanSize,
        rawSize: res.size_bytes ?? file.size,
      })
      setFileUrl(res.file_url || "")
      setEpubFilename(res.filename || file.name)
      setEpubSizeBytes(res.size_bytes ?? file.size)
      setEpubReplaced(true)
    } catch (err: any) {
      clearInterval(progressTimer)
      setEpubError(err?.message || "Échec du téléversement du fichier ePub.")
      if (epubInputRef.current) epubInputRef.current.value = ""
    } finally {
      setTimeout(() => setEpubUploading(false), 400)
    }
  }

  // Création d'une nouvelle catégorie via POST /api/v1/admin/categories
  const handleAddNewCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newCategoryName.trim()
    if (!trimmed || creatingCategory) return

    setCreatingCategory(true)
    setCategoryFeedback(null)

    try {
      const res = await createAdminCategoryApi({
        name: trimmed,
        description: newCategoryDescription.trim() || undefined,
      })
      const created: AdminCategory = res.category ?? {
        id: `cat-${Date.now()}`,
        name: trimmed,
        slug: trimmed.toLowerCase().replace(/\s+/g, "-"),
        description: newCategoryDescription.trim() || null,
        books_count: 0,
      }

      setAdminCategories((prev) => {
        const exists = prev.some(
          (c) =>
            (created.id && c.id === created.id) ||
            c.name.toLowerCase() === created.name.toLowerCase(),
        )
        return exists ? prev : [...prev, created]
      })
      setField("category", created.name)
      onCategoryUsed?.(created.name)
      setNewCategoryName("")
      setNewCategoryDescription("")
      setIsAddingCategory(false)
      setCategoryFeedback({
        tone: "success",
        message: `Catégorie « ${created.name} » créée et sélectionnée.`,
      })
    } catch (err: unknown) {
      if (
        err instanceof ApiError &&
        (err.status === 409 || err.code === "CATEGORY_EXISTS")
      ) {
        const fromDetails = extractCategoryFromErrorDetails(err.details)
        let matched =
          fromDetails ?? findMatchingCategory(adminCategories, trimmed)

        if (!matched) {
          try {
            const refreshed = await getAdminCategoriesApi()
            setAdminCategories(refreshed)
            matched = findMatchingCategory(refreshed, trimmed)
          } catch {}
        } else if (fromDetails) {
          setAdminCategories((prev) => {
            const exists = prev.some(
              (c) =>
                (fromDetails.id && c.id === fromDetails.id) ||
                c.name.toLowerCase() === fromDetails.name.toLowerCase(),
            )
            return exists ? prev : [...prev, fromDetails]
          })
        }

        if (matched) {
          setField("category", matched.name)
          onCategoryUsed?.(matched.name)
        }
        setNewCategoryName("")
        setNewCategoryDescription("")
        setIsAddingCategory(false)
        setCategoryFeedback({
          tone: "warning",
          message:
            err.message ||
            (matched
              ? `Cette catégorie existe déjà : « ${matched.name} » a été sélectionnée.`
              : "Cette catégorie existe déjà."),
        })
      } else {
        setCategoryFeedback({
          tone: "error",
          message:
            err instanceof Error
              ? err.message
              : "Impossible de créer la catégorie.",
        })
      }
    } finally {
      setCreatingCategory(false)
    }
  }

  // Liste des auteurs pour l'autocomplétion
  const existingAuthors = useMemo(() => {
    const set = new Set<string>()
    existingBooks.forEach((b) => {
      if (b.author?.trim()) set.add(b.author.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"))
  }, [existingBooks])

  // Options affichées dans la liste déroulante des catégories
  const categoryOptions = useMemo(() => {
    const list = [...adminCategories]
    if (
      form.category.trim() &&
      !list.some(
        (c) => c.name.toLowerCase() === form.category.trim().toLowerCase(),
      )
    ) {
      list.unshift({
        id: "__current__",
        name: form.category.trim(),
        slug: form.category.trim().toLowerCase(),
        books_count: 0,
      })
    }
    return list
  }, [adminCategories, form.category])

  // Présence ePub : nouveau fichier téléversé OU fichier déjà rattaché côté backend (has_file / file_url / epub_filename)
  const hasEpub = Boolean((epubReplaced && fileUrl) || existingHasFile || (!isEdit && fileUrl))
  const hasCover = form.cover.trim().length > 0

  // Validation : en publication, couverture + ePub obligatoires ; en brouillon, champs principaux requis
  const missingFields: string[] = []
  if (!form.title.trim()) missingFields.push("Titre")
  if (!form.author.trim()) missingFields.push("Auteur")
  if (!(Number(form.price) > 0)) missingFields.push("Prix (> 0 FCFA)")
  if (!form.category.trim()) missingFields.push("Catégorie")
  if (form.published && !hasCover) missingFields.push("Couverture")
  if (form.published && !hasEpub) missingFields.push("Fichier ePub")

  const isValid = missingFields.length === 0

  const handleSave = useCallback(async () => {
    if (!isValid || epubUploading || coverUploading || saving) return

    setSaving(true)
    setSaveError(null)

    const id = book?.id ?? `book-${Date.now()}`
    const description =
      form.description.trim() ||
      `${form.title.trim()} par ${form.author.trim()}. Une œuvre publiée sur YéYéBook.`

    const finalBook: Book = {
      id,
      slug: book?.slug,
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || undefined,
      author: form.author.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      pages: Number(form.pages) || 0,
      year: Number(form.year) || new Date().getFullYear(),
      rating: book?.rating ?? 0,
      reviews: book?.reviews ?? 0,
      cover: form.cover.trim(),
      file_url: epubReplaced ? fileUrl : book?.file_url,
      epub_filename: epubReplaced
        ? epubFilename || epubFile?.name
        : existingEpubFilename || book?.epub_filename,
      has_file: hasEpub,
      file_size: epubReplaced
        ? epubSizeBytes
        : existingFileSize ?? book?.file_size,
      language: form.language,
      description,
      chapters: book?.chapters ?? [],
      status: form.published ? "published" : "draft",
      published: form.published,
    }

    onCategoryUsed?.(form.category.trim())

    try {
      await onSave(finalBook, { isEdit, epubReplaced })
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer le livre. Vérifiez vos champs et réessayez.",
      )
    } finally {
      setSaving(false)
    }
  }, [
    isValid,
    epubUploading,
    coverUploading,
    saving,
    book,
    form,
    epubReplaced,
    fileUrl,
    epubFilename,
    epubFile,
    existingEpubFilename,
    hasEpub,
    epubSizeBytes,
    existingFileSize,
    isEdit,
    onCategoryUsed,
    onSave,
  ])

  // Raccourci clavier Ctrl+S ou Cmd+S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (isValid && !epubUploading && !coverUploading && !saving) {
          void handleSave()
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isValid, epubUploading, coverUploading, saving, handleSave])

  const existingSizeLabel =
    typeof existingFileSize === "number" && existingFileSize > 0
      ? existingFileSize > 1024 * 1024
        ? `${(existingFileSize / (1024 * 1024)).toFixed(1)} Mo`
        : `${Math.round(existingFileSize / 1024)} Ko`
      : null

  return (
    <div className="flex flex-col flex-1 animate-fade min-w-0">
      {/* Barre supérieure d'actions sticky adaptée mobile & desktop */}
      <header className="sticky top-0 z-30 bg-surface-bg/95 backdrop-blur-md border-b border-border-secondary shadow-xs">
        <div className="max-w-[1500px] mx-auto px-md sm:px-lg md:px-2xl min-h-[58px] sm:min-h-[68px] py-xs sm:py-0 flex items-center justify-between gap-sm sm:gap-md">
          <div className="flex items-center gap-xs sm:gap-md min-w-0">
            <button
              onClick={onClose}
              type="button"
              className="inline-flex items-center gap-1.5 px-sm sm:px-md py-1.5 rounded-corner-md text-label-sm font-medium text-text-secondary hover:bg-surface-hover hover:text-text-primary transition-colors cursor-pointer shrink-0"
              title="Retourner au catalogue"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Catalogue</span>
            </button>
            <div className="h-4 w-[1px] bg-border-secondary hidden sm:block shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] sm:text-video-title font-semibold uppercase tracking-wider text-brand-primary">
                  {book ? "Édition de livre" : "Nouveau livre"}
                </span>
                {form.published ? (
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-corner-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    <Eye className="w-3 h-3" />
                    Public
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-corner-full bg-border-secondary text-text-secondary">
                    <EyeOff className="w-3 h-3" />
                    Brouillon
                  </span>
                )}
              </div>
              <h1 className="text-label sm:text-heading font-semibold text-text-primary truncate max-w-[200px] sm:max-w-[400px] md:max-w-[550px]">
                {form.title.trim() || (book ? "Modifier le livre" : "Ajouter un titre au catalogue")}
              </h1>
            </div>
          </div>

          {/* Boutons d'action dans l'en-tête (Desktop & Tablette) */}
          <div className="hidden sm:flex items-center gap-sm shrink-0">
            <Button variant="neutral" size="medium" onClick={onClose} disabled={saving}>
              Annuler
            </Button>
            <Button
              variant="primary"
              size="medium"
              disabled={!isValid || epubUploading || coverUploading || saving}
              onClick={() => void handleSave()}
              iconStart={
                epubUploading || coverUploading || saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )
              }
            >
              {saving
                ? "Enregistrement…"
                : epubUploading
                  ? "Téléversement ePub…"
                  : coverUploading
                    ? "Téléversement couverture…"
                    : book
                      ? "Enregistrer"
                      : "Créer le titre"}
            </Button>
          </div>

          {/* Bouton rapide d'enregistrement sur mobile */}
          <div className="flex sm:hidden items-center gap-xs shrink-0">
            <button
              type="button"
              disabled={!isValid || epubUploading || coverUploading || saving}
              onClick={() => void handleSave()}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-corner-md text-xs font-semibold shadow-xs transition-all cursor-pointer ${
                !isValid || epubUploading || coverUploading || saving
                  ? "bg-brand-primary/40 text-on-brand/70 cursor-not-allowed"
                  : "bg-brand-primary text-on-brand hover:brightness-105 active:scale-95"
              }`}
            >
              {epubUploading || coverUploading || saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{saving ? "Envoi…" : book ? "Enregistrer" : "Créer"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenu principal du formulaire */}
      <main className="flex-1 max-w-[1500px] w-full mx-auto px-sm sm:px-md md:px-xl py-md sm:py-xl md:py-2xl pb-28 sm:pb-12">
        {saveError && (
          <div
            role="alert"
            className="mb-lg flex items-start gap-sm rounded-corner-lg border border-danger/30 bg-state-error-bg px-lg py-md text-label-sm font-medium text-danger"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{saveError}</span>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-md sm:gap-xl lg:gap-2xl items-start">
          {/* Colonne Gauche : Données éditoriales et métadonnées */}
          <div className="flex flex-col gap-md sm:gap-xl lg:gap-2xl min-w-0">
            {/* Carte 1 : Informations principales */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <div className="flex items-center gap-sm mb-md sm:mb-lg">
                <span className="w-8 h-8 rounded-corner-md bg-brand-tertiary text-brand-primary flex items-center justify-center shrink-0">
                  <BookText className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-label sm:text-title font-semibold text-text-primary">
                    Informations de l'œuvre
                  </h2>
                  <p className="text-video-title text-text-tertiary truncate">
                    Titre, auteur et caractéristiques de l'édition.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-md sm:gap-lg">
                {/* Titre */}
                <div>
                  <label
                    htmlFor="book-title-input"
                    className="block text-label-sm font-semibold text-text-primary mb-xs"
                  >
                    Titre du livre <span className="text-brand-primary">*</span>
                  </label>
                  <input
                    id="book-title-input"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setField("title", e.target.value)}
                    placeholder="ex: Une si longue lettre, Le pagne noir..."
                    className="w-full text-base sm:text-title font-medium rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-xl py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all min-h-[44px]"
                  />
                </div>

                {/* Sous-titre optionnel */}
                <div>
                  <label
                    htmlFor="book-subtitle-input"
                    className="block text-label-sm font-medium text-text-secondary mb-xs"
                  >
                    Sous-titre <span className="text-text-tertiary text-video-title">(Optionnel)</span>
                  </label>
                  <input
                    id="book-subtitle-input"
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setField("subtitle", e.target.value)}
                    placeholder="ex: Roman épistolaire africain, Tome 1..."
                    className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/20 transition-all min-h-[44px]"
                  />
                </div>

                {/* Auteur avec autocomplétion */}
                <div>
                  <label
                    htmlFor="book-author-input"
                    className="block text-label-sm font-semibold text-text-primary mb-xs"
                  >
                    Auteur ou autrice <span className="text-brand-primary">*</span>
                  </label>
                  <input
                    id="book-author-input"
                    type="text"
                    list="existing-authors-list"
                    required
                    value={form.author}
                    onChange={(e) => setField("author", e.target.value)}
                    placeholder="ex: Mariama Bâ, Chinua Achebe, Bernard Dadié..."
                    className="w-full text-base sm:text-label-sm font-medium rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all min-h-[44px]"
                  />
                  <datalist id="existing-authors-list">
                    {existingAuthors.map((authorName) => (
                      <option key={authorName} value={authorName} />
                    ))}
                  </datalist>
                  <p className="text-video-title text-text-tertiary mt-1">
                    Choisissez parmi les auteurs existants ou tapez librement le nom d'un nouvel auteur.
                  </p>
                </div>

                {/* Grille responsive : Prix, Pages, Année, Langue */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md sm:gap-lg pt-xs">
                  <div>
                    <label
                      htmlFor="book-price-input"
                      className="block text-label-sm font-semibold text-text-primary mb-xs"
                    >
                      Prix de vente <span className="text-brand-primary">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="book-price-input"
                        type="text"
                        required
                        inputMode="numeric"
                        value={form.price}
                        onChange={(e) => setField("price", e.target.value.replace(/[^0-9]/g, ""))}
                        placeholder="2500"
                        className="w-full text-base sm:text-label-sm font-semibold rounded-corner-md border border-border-secondary bg-surface-bg pl-md sm:pl-lg pr-14 py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all tabular-nums min-h-[44px]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-video-title font-bold text-text-tertiary pointer-events-none">
                        FCFA
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="book-pages-input"
                      className="block text-label-sm font-medium text-text-secondary mb-xs"
                    >
                      Nombre de pages
                    </label>
                    <input
                      id="book-pages-input"
                      type="text"
                      inputMode="numeric"
                      value={form.pages}
                      onChange={(e) => setField("pages", e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="165"
                      className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/20 transition-all tabular-nums min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="book-year-input"
                      className="block text-label-sm font-medium text-text-secondary mb-xs"
                    >
                      Année d'édition
                    </label>
                    <input
                      id="book-year-input"
                      type="text"
                      inputMode="numeric"
                      value={form.year}
                      onChange={(e) => setField("year", e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="2026"
                      className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/20 transition-all tabular-nums min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="book-language-select"
                      className="block text-label-sm font-medium text-text-secondary mb-xs"
                    >
                      Langue <span className="text-brand-primary">*</span>
                    </label>
                    <select
                      id="book-language-select"
                      value={form.language}
                      onChange={(e) => setField("language", e.target.value)}
                      className="w-full text-base sm:text-label-sm font-medium rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/20 transition-all min-h-[44px]"
                    >
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label} ({lang.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* Carte 2 : Catégorie & Classification (GET/POST /api/v1/admin/categories) */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sm mb-md sm:mb-lg">
                <div className="flex items-center gap-sm">
                  <span className="w-8 h-8 rounded-corner-md bg-brand-tertiary text-brand-primary flex items-center justify-center shrink-0">
                    <Tag className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-label sm:text-title font-semibold text-text-primary">
                      Catégorie de l'ouvrage <span className="text-brand-primary">*</span>
                    </h2>
                    <p className="text-video-title text-text-tertiary">
                      Sélectionnez une catégorie existante ou créez-en une nouvelle.
                    </p>
                  </div>
                </div>

                {!isAddingCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCategory(true)
                      setCategoryFeedback(null)
                    }}
                    className="inline-flex items-center justify-center gap-xs px-md py-2 rounded-corner-md bg-brand-primary/10 text-brand-primary hover:bg-brand-primary hover:text-white text-xs sm:text-label-sm font-semibold transition-all cursor-pointer min-h-[40px] w-full sm:w-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nouvelle catégorie</span>
                  </button>
                )}
              </div>

              {/* Message de retour création / doublon de catégorie */}
              {categoryFeedback && (
                <div
                  role={categoryFeedback.tone === "error" ? "alert" : "status"}
                  className={`mb-md p-sm sm:p-md rounded-corner-md border text-xs sm:text-label-sm flex items-start gap-sm animate-fade ${
                    categoryFeedback.tone === "success"
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800"
                      : categoryFeedback.tone === "warning"
                        ? "bg-amber-50 border-amber-300 text-amber-950"
                        : "bg-state-error-bg border-danger/30 text-danger"
                  }`}
                >
                  {categoryFeedback.tone === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  ) : (
                    <AlertCircle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        categoryFeedback.tone === "warning"
                          ? "text-amber-700"
                          : "text-danger"
                      }`}
                    />
                  )}
                  <span>{categoryFeedback.message}</span>
                </div>
              )}

              {/* Formulaire dynamique d'ajout d'une nouvelle catégorie */}
              {isAddingCategory && (
                <div className="mb-md sm:mb-lg p-md sm:p-lg rounded-corner-lg border-2 border-dashed border-brand-primary/40 bg-brand-tertiary/30 animate-fade">
                  <form onSubmit={(e) => void handleAddNewCategory(e)} className="flex flex-col gap-md">
                    <p className="text-xs sm:text-label-sm font-semibold text-text-primary flex items-center gap-xs">
                      <Sparkles className="w-4 h-4 text-brand-primary" />
                      Nouvelle catégorie
                    </p>
                    <div className="flex flex-col gap-sm">
                      <div>
                        <label
                          htmlFor="new-category-name"
                          className="block text-video-title font-medium text-text-secondary mb-xs"
                        >
                          Nom de la catégorie <span className="text-brand-primary">*</span>
                        </label>
                        <input
                          id="new-category-name"
                          type="text"
                          autoFocus
                          disabled={creatingCategory}
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="ex: Informatique, Business, Développement personnel..."
                          className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="new-category-description"
                          className="block text-video-title font-medium text-text-secondary mb-xs"
                        >
                          Description <span className="text-text-tertiary font-normal">(facultative)</span>
                        </label>
                        <input
                          id="new-category-description"
                          type="text"
                          disabled={creatingCategory}
                          value={newCategoryDescription}
                          onChange={(e) => setNewCategoryDescription(e.target.value)}
                          placeholder="Courte présentation de la catégorie..."
                          className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 min-h-[44px]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-sm">
                      <Button
                        type="submit"
                        variant="primary"
                        size="medium"
                        iconStart={
                          creatingCategory ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Check className="w-4 h-4" />
                          )
                        }
                        disabled={!newCategoryName.trim() || creatingCategory}
                      >
                        {creatingCategory ? "Création…" : "Créer la catégorie"}
                      </Button>
                      <Button
                        type="button"
                        variant="neutral"
                        size="medium"
                        disabled={creatingCategory}
                        onClick={() => {
                          setIsAddingCategory(false)
                          setNewCategoryName("")
                          setNewCategoryDescription("")
                        }}
                      >
                        Annuler
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Liste déroulante remplie depuis GET /api/v1/admin/categories */}
              <div className="flex flex-col gap-xs">
                <label
                  htmlFor="book-category-select"
                  className="block text-label-sm font-medium text-text-secondary"
                >
                  Catégorie attribuée <span className="text-brand-primary">*</span>
                </label>

                {categoriesError ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sm rounded-corner-md border border-danger/30 bg-state-error-bg px-md py-sm text-label-sm text-danger">
                    <span className="flex items-center gap-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {categoriesError}
                    </span>
                    <button
                      type="button"
                      onClick={() => void loadCategories()}
                      className="inline-flex items-center gap-xs text-xs font-semibold underline cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      Réessayer
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      id="book-category-select"
                      value={form.category}
                      disabled={categoriesLoading && categoryOptions.length === 0}
                      onChange={(e) => {
                        setField("category", e.target.value)
                        if (e.target.value.trim()) {
                          onCategoryUsed?.(e.target.value.trim())
                        }
                      }}
                      className="w-full text-base sm:text-label-sm font-medium rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all min-h-[44px] cursor-pointer disabled:opacity-60"
                    >
                      {categoriesLoading && categoryOptions.length === 0 ? (
                        <option value="">Chargement des catégories…</option>
                      ) : categoryOptions.length === 0 ? (
                        <option value="">
                          Aucune catégorie — utilisez « Nouvelle catégorie »
                        </option>
                      ) : (
                        <>
                          {!form.category && (
                            <option value="">Sélectionner une catégorie…</option>
                          )}
                          {categoryOptions.map((cat) => (
                            <option key={cat.id || cat.name} value={cat.name}>
                              {cat.name}
                              {cat.books_count > 0
                                ? ` (${cat.books_count} livre${cat.books_count > 1 ? "s" : ""})`
                                : ""}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>
                )}

                {!categoriesLoading && !categoriesError && adminCategories.length > 0 && (
                  <p className="text-video-title text-text-tertiary">
                    {adminCategories.length} catégorie{adminCategories.length > 1 ? "s" : ""} disponible{adminCategories.length > 1 ? "s" : ""} · votre choix est conservé pour le prochain livre.
                  </p>
                )}
              </div>
            </section>

            {/* Carte 3 : Résumé & Description éditoriale */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <div className="flex items-center justify-between mb-sm sm:mb-md">
                <div>
                  <h2 className="text-label sm:text-title font-semibold text-text-primary">
                    Description & Synopsis
                  </h2>
                  <p className="text-video-title text-text-tertiary">
                    Présentez l'intrigue et l'intérêt de l'ouvrage.
                  </p>
                </div>
                <span className="text-video-title text-text-tertiary tabular-nums shrink-0">
                  {form.description.length} car.
                </span>
              </div>

              <textarea
                id="book-description-editor"
                rows={6}
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                placeholder="Rédigez ici le résumé officiel ou la quatrième de couverture de l'ouvrage..."
                className="w-full rounded-corner-lg border border-border-secondary bg-surface-bg px-md sm:px-xl py-sm sm:py-lg text-base sm:text-label-sm text-text-primary placeholder:text-text-tertiary resize-y focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all leading-relaxed min-h-[130px]"
              />
            </section>

            {/* Carte 4 : Visibilité & Statut */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <h2 className="text-label sm:text-title font-semibold text-text-primary mb-xs">
                Statut de diffusion
              </h2>
              <p className="text-video-title text-text-tertiary mb-md">
                Définissez la visibilité publique de cet ouvrage.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm sm:gap-md">
                <button
                  type="button"
                  onClick={() => setField("published", true)}
                  aria-pressed={form.published}
                  className={`flex items-start gap-md p-md sm:p-lg rounded-corner-lg border text-left transition-all cursor-pointer ${
                    form.published
                      ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600/30"
                      : "border-border-secondary bg-surface-bg hover:bg-surface-secondary-bg"
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-corner-md flex items-center justify-center shrink-0 ${
                      form.published
                        ? "bg-emerald-600 text-white"
                        : "bg-surface-secondary-bg text-text-tertiary"
                    }`}
                  >
                    <Eye className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-label-sm font-semibold text-text-primary">
                      Publié immédiatement
                    </p>
                    <p className="text-video-title text-text-secondary mt-0.5 leading-snug">
                      Visible dans le catalogue et disponible à l'achat par les clients.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setField("published", false)}
                  aria-pressed={!form.published}
                  className={`flex items-start gap-md p-md sm:p-lg rounded-corner-lg border text-left transition-all cursor-pointer ${
                    !form.published
                      ? "border-brand-primary bg-brand-primary/10 ring-1 ring-brand-primary/30"
                      : "border-border-secondary bg-surface-bg hover:bg-surface-secondary-bg"
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-corner-md flex items-center justify-center shrink-0 ${
                      !form.published
                        ? "bg-brand-primary text-white"
                        : "bg-surface-secondary-bg text-text-tertiary"
                    }`}
                  >
                    <EyeOff className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-label-sm font-semibold text-text-primary">
                      Enregistrer en brouillon
                    </p>
                    <p className="text-video-title text-text-secondary mt-0.5 leading-snug">
                      Masqué du catalogue public, visible uniquement dans l'administration.
                    </p>
                  </div>
                </button>
              </div>
            </section>
          </div>

          {/* Colonne Droite : Couverture, Fichier ePub et Synthèse */}
          <div className="flex flex-col gap-md sm:gap-xl lg:gap-2xl lg:sticky lg:top-[88px] min-w-0">
            {/* Carte 5 : Couverture du livre */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <div className="flex items-center justify-between mb-sm sm:mb-md">
                <div>
                  <h3 className="text-label-sm sm:text-label font-semibold text-text-primary">
                    Couverture de l'e-book <span className="text-brand-primary">*</span>
                  </h3>
                  <p className="text-video-title text-text-tertiary">
                    Format portrait (ratio 2:3 recommandé)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUseUrlMode(!useUrlMode)
                    setCoverError(null)
                  }}
                  className="text-xs sm:text-video-title font-semibold text-brand-primary hover:underline cursor-pointer"
                >
                  {useUrlMode ? "Importer un fichier" : "Saisir une URL"}
                </button>
              </div>

              {useUrlMode ? (
                <div className="flex flex-col gap-sm">
                  <input
                    type="url"
                    value={form.cover}
                    onChange={(e) => {
                      setCoverError(null)
                      setField("cover", e.target.value)
                    }}
                    placeholder="https://images.example.com/cover.jpg"
                    className="w-full text-base sm:text-label-sm rounded-corner-md border border-border-secondary bg-surface-bg px-md sm:px-lg py-sm sm:py-md text-text-primary placeholder:text-text-tertiary focus:border-brand-primary focus:outline-none min-h-[44px]"
                  />
                  {form.cover && (
                    <div className="w-32 h-48 rounded-corner-md overflow-hidden bg-brand-tertiary border border-border-secondary mx-auto mt-sm shadow-md">
                      <img
                        src={form.cover}
                        alt="Aperçu couverture"
                        className="w-full h-full object-cover"
                        onError={() => setCoverError("Impossible de charger l'image depuis cette URL.")}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        void handleCoverFile(e.target.files[0])
                      }
                    }}
                  />

                  {form.cover ? (
                    <div className="flex flex-col items-center gap-md p-md rounded-corner-lg border border-border-secondary bg-surface-secondary-bg/40">
                      <div className="w-32 sm:w-36 h-48 sm:h-52 rounded-corner-md overflow-hidden bg-brand-tertiary border border-border-secondary shadow-md relative group">
                        <img
                          src={form.cover}
                          alt="Couverture"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = ""
                            setCoverError("Impossible de charger l'image.")
                          }}
                        />
                        {coverUploading && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-white animate-spin" />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-md">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs sm:text-label-sm text-brand-primary font-semibold hover:underline cursor-pointer"
                        >
                          Remplacer la photo
                        </button>
                        <span className="text-border-secondary">·</span>
                        <button
                          type="button"
                          onClick={() => {
                            setField("cover", "")
                            if (fileInputRef.current) fileInputRef.current.value = ""
                          }}
                          className="text-xs sm:text-label-sm text-danger hover:underline cursor-pointer inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Supprimer
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault()
                        setIsDraggingCover(true)
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault()
                        setIsDraggingCover(false)
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        setIsDraggingCover(false)
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          void handleCoverFile(e.dataTransfer.files[0])
                        }
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-corner-xl p-lg sm:p-2xl flex flex-col items-center justify-center gap-sm text-center cursor-pointer transition-all min-h-[160px] ${
                        isDraggingCover
                          ? "border-brand-primary bg-brand-primary/10 scale-[1.02]"
                          : "border-border-primary bg-surface-secondary-bg/40 hover:bg-surface-secondary-bg hover:border-brand-primary"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-corner-full bg-brand-tertiary text-brand-primary flex items-center justify-center">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-label-sm font-semibold text-text-primary">
                          Touchez pour importer votre photo
                        </p>
                        <p className="text-video-title text-text-secondary mt-0.5">
                          ou <span className="text-brand-primary underline font-medium">glissez-déposez un fichier</span>
                        </p>
                      </div>
                      <p className="text-[11px] text-text-tertiary">
                        JPG, PNG ou WEBP · 5 Mo maximum
                      </p>
                    </div>
                  )}
                </div>
              )}

              {coverError && (
                <p className="text-video-title text-danger flex items-center gap-xs mt-sm">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {coverError}
                </p>
              )}
            </section>

            {/* Carte 6 : Fichier ePub Numérique */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg md:p-xl shadow-xs">
              <div className="flex items-center justify-between mb-xs sm:mb-sm">
                <h3 className="text-label-sm sm:text-label font-semibold text-text-primary">
                  Fichier ePub numérique <span className="text-brand-primary">*</span>
                </h3>
                <span className="text-[10px] sm:text-[11px] font-semibold text-text-tertiary uppercase tracking-wider">
                  Phase 1 · ePub 3
                </span>
              </div>
              <p className="text-video-title text-text-tertiary mb-sm sm:mb-md">
                Fichier .epub requis pour le lecteur web YéYéBook (50 Mo max).
              </p>

              <input
                type="file"
                ref={epubInputRef}
                accept=".epub,application/epub+zip"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    void handleEpubFile(e.target.files[0])
                  }
                }}
              />

              {epubUploading ? (
                /* Barre de progression animée */
                <div className="p-md sm:p-lg rounded-corner-lg border border-brand-primary/40 bg-surface-secondary-bg flex flex-col gap-sm animate-fade">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-xs">
                      <BookOpen className="w-4 h-4 text-brand-primary animate-pulse" />
                      <span className="text-xs sm:text-label-sm font-semibold text-text-primary">
                        Téléversement de l'ePub...
                      </span>
                    </div>
                    <span className="text-xs sm:text-label-sm font-bold text-brand-primary tabular-nums">
                      {epubProgress}%
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-corner-full bg-border-secondary overflow-hidden">
                    <div
                      className="h-full bg-brand-primary rounded-corner-full transition-all duration-200 ease-out"
                      style={{ width: `${epubProgress}%` }}
                    />
                  </div>

                  <p className="text-video-title text-text-secondary">{epubStatusText}</p>
                </div>
              ) : epubReplaced && epubFile ? (
                /* Nouveau fichier ePub téléversé (remplacement ou création) */
                <div className="flex items-center gap-sm sm:gap-md p-md rounded-corner-lg border border-emerald-500/30 bg-emerald-500/5">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-corner-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-xs">
                      <p className="text-xs sm:text-label-sm font-semibold text-text-primary truncate">
                        {isEdit ? `Nouveau fichier : ${epubFile.name}` : epubFile.name}
                      </p>
                      <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                    </div>
                    <p className="text-video-title text-text-tertiary">
                      {epubFile.size} · Prêt pour la lecture
                    </p>
                  </div>
                  <div className="flex items-center gap-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => epubInputRef.current?.click()}
                      className="text-video-title text-brand-primary font-semibold hover:underline cursor-pointer px-sm py-xs"
                    >
                      Remplacer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEpubFile(null)
                        setFileUrl("")
                        setEpubFilename("")
                        setEpubSizeBytes(undefined)
                        setEpubReplaced(false)
                        if (epubInputRef.current) epubInputRef.current.value = ""
                      }}
                      aria-label={
                        existingHasFile
                          ? "Annuler le remplacement et conserver l'ePub actuel"
                          : "Supprimer l'ePub"
                      }
                      title={
                        existingHasFile
                          ? "Conserver le fichier actuel"
                          : "Supprimer l'ePub"
                      }
                      className="text-text-tertiary hover:text-danger p-xs transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : existingHasFile ? (
                /* Fichier ePub déjà rattaché côté backend (has_file: true) */
                <div className="flex flex-col sm:flex-row sm:items-center gap-sm sm:gap-md p-md rounded-corner-lg border border-emerald-500/30 bg-emerald-500/5">
                  <div className="flex items-center gap-sm sm:gap-md flex-1 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-corner-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-xs">
                        <p className="text-xs sm:text-label-sm font-semibold text-text-primary truncate">
                          Fichier actuel : {existingEpubFilename || "Fichier ePub rattaché"}
                        </p>
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                      </div>
                      <p className="text-video-title text-text-tertiary">
                        {existingSizeLabel ? `${existingSizeLabel} · ` : ""}
                        Conservé automatiquement si non remplacé
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => epubInputRef.current?.click()}
                    className="inline-flex items-center justify-center rounded-corner-md border border-brand-primary/30 bg-surface-bg px-md py-xs text-xs sm:text-video-title font-semibold text-brand-primary hover:bg-brand-primary hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    Remplacer
                  </button>
                </div>
              ) : (
                /* Zone de dépôt ePub tactile */
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingEpub(true)
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault()
                    setIsDraggingEpub(false)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingEpub(false)
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      void handleEpubFile(e.dataTransfer.files[0])
                    }
                  }}
                  onClick={() => epubInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-corner-xl p-lg sm:p-xl flex flex-col items-center justify-center gap-sm text-center cursor-pointer transition-all min-h-[140px] ${
                    isDraggingEpub
                      ? "border-brand-primary bg-brand-primary/10 scale-[1.02]"
                      : "border-border-primary bg-surface-secondary-bg/40 hover:bg-surface-secondary-bg hover:border-brand-primary"
                  }`}
                >
                  <div className="w-10 h-10 rounded-corner-full bg-brand-tertiary text-brand-primary flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-label-sm font-semibold text-text-primary">
                      Touchez pour importer le fichier .epub
                    </p>
                    <p className="text-video-title text-text-secondary mt-0.5">
                      ou <span className="text-brand-primary underline font-medium">glissez-déposez le fichier</span>
                    </p>
                  </div>
                  <p className="text-[11px] text-text-tertiary">
                    Format .epub uniquement · 50 Mo maximum
                  </p>
                </div>
              )}

              {epubError && (
                <p className="text-video-title text-danger flex items-center gap-xs mt-sm">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {epubError}
                </p>
              )}
            </section>

            {/* Carte 7 : Résumé des prérequis avant enregistrement */}
            <section className="rounded-corner-xl bg-surface-bg border border-border-secondary p-md sm:p-lg shadow-xs">
              <h4 className="text-xs sm:text-label-sm font-semibold text-text-primary mb-sm flex items-center gap-xs">
                <Info className="w-4 h-4 text-brand-primary" />
                Vérification des éléments requis
              </h4>

              <ul className="flex flex-col gap-1.5 text-video-title">
                <li className="flex items-center gap-sm">
                  {form.title.trim() ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span className={form.title.trim() ? "text-text-primary" : "text-text-tertiary"}>
                    Titre du livre
                  </span>
                </li>

                <li className="flex items-center gap-sm">
                  {form.author.trim() ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span className={form.author.trim() ? "text-text-primary" : "text-text-tertiary"}>
                    Auteur ou autrice
                  </span>
                </li>

                <li className="flex items-center gap-sm">
                  {Number(form.price) > 0 ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span className={Number(form.price) > 0 ? "text-text-primary" : "text-text-tertiary"}>
                    Prix de vente en FCFA
                  </span>
                </li>

                <li className="flex items-center gap-sm">
                  {form.category.trim() ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span className={form.category.trim() ? "text-text-primary" : "text-text-tertiary"}>
                    Catégorie {form.category.trim() ? `(${form.category})` : ""}
                  </span>
                </li>

                <li className="flex items-center gap-sm">
                  {hasCover ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span className={hasCover ? "text-text-primary" : "text-text-tertiary"}>
                    Couverture de l'e-book{!hasCover && !form.published ? " (requise pour publier)" : ""}
                  </span>
                </li>

                <li className="flex items-center gap-sm">
                  {hasEpub ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-border-secondary shrink-0" />
                  )}
                  <span
                    className={
                      hasEpub
                        ? "text-text-primary"
                        : "text-text-tertiary"
                    }
                  >
                    Fichier numérique .epub{!hasEpub && !form.published ? " (requis pour publier)" : ""}
                  </span>
                </li>
              </ul>

              {missingFields.length > 0 && (
                <div className="mt-sm p-sm rounded-corner-md bg-brand-primary/5 border border-brand-primary/20 text-video-title text-brand-primary">
                  Manquant : {missingFields.join(", ")}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Barre d'action sticky en bas d'écran sur MOBILE (< sm) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-bg/95 backdrop-blur-md border-t border-border-secondary p-sm px-md flex items-center justify-between gap-sm shadow-xl">
        <button
          type="button"
          disabled={saving}
          onClick={onClose}
          className="px-md py-2 rounded-corner-md text-xs font-semibold text-text-secondary hover:bg-surface-secondary-bg cursor-pointer disabled:opacity-50"
        >
          Annuler
        </button>

        <div className="flex items-center gap-2">
          {missingFields.length > 0 && (
            <span className="text-[11px] font-semibold text-text-tertiary">
              {missingFields.length} manquant{missingFields.length > 1 ? "s" : ""}
            </span>
          )}
          <Button
            variant="primary"
            size="medium"
            disabled={!isValid || epubUploading || coverUploading || saving}
            onClick={() => void handleSave()}
            iconStart={
              epubUploading || coverUploading || saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )
            }
          >
            {saving
              ? "Enregistrement…"
              : epubUploading
                ? "Envoi ePub…"
                : coverUploading
                  ? "Envoi image…"
                  : book
                    ? "Enregistrer"
                    : "Créer le livre"}
          </Button>
        </div>
      </div>
    </div>
  )
}
