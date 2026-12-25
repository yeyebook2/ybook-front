import { useEffect, useRef, useState } from "react"
import {
  BookOpen,
  Home,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react"

import { Wordmark } from "@/components/brand/Wordmark"
import { isAdminUser } from "@/features/auth/auth.api"
import type { AuthUser } from "@/features/auth/types"

type DashboardHeaderProps = {
  user: AuthUser
  activeTab?: "overview" | "orders" | "profile"
  onSelectTab?: (tab: "overview" | "orders" | "profile") => void
  onHome: () => void
  onCatalog: () => void
  onLibrary: () => void
  onAdmin?: () => void
  onLogout: () => void
}

export function DashboardHeader({
  user,
  activeTab = "overview",
  onSelectTab,
  onHome,
  onCatalog,
  onLibrary,
  onAdmin,
  onLogout,
}: DashboardHeaderProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuContainerRef = useRef<HTMLDivElement>(null)
  const showAdminLink = isAdminUser(user) && Boolean(onAdmin)

  useEffect(() => {
    if (!userMenuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [userMenuOpen])

  return (
    <header className="sticky top-0 z-30 border-b border-border-secondary bg-surface-bg/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] w-full max-w-[1320px] items-center gap-md px-lg sm:gap-xl sm:px-xl md:px-2xl">
        <button
          type="button"
          onClick={onHome}
          className="shrink-0 cursor-pointer transition-opacity hover:opacity-80"
          aria-label="YéYéBook — accueil public"
        >
          <Wordmark className="h-8 w-auto" />
        </button>

        <nav
          className="hidden items-center gap-xs lg:flex"
          aria-label="Navigation de votre espace"
        >
          <button
            type="button"
            onClick={() => onSelectTab?.("overview")}
            aria-current={activeTab === "overview" ? "page" : undefined}
            className={`cursor-pointer rounded-corner-full px-lg py-sm text-label-sm font-semibold transition-colors ${
              activeTab === "overview"
                ? "bg-brand-primary text-on-brand"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            Aperçu
          </button>
          <button
            type="button"
            onClick={() => onSelectTab?.("orders")}
            aria-current={activeTab === "orders" ? "page" : undefined}
            className={`cursor-pointer rounded-corner-full px-lg py-sm text-label-sm font-semibold transition-colors ${
              activeTab === "orders"
                ? "bg-brand-primary text-on-brand"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            Mes commandes
          </button>
          <button
            type="button"
            onClick={() => onSelectTab?.("profile")}
            aria-current={activeTab === "profile" ? "page" : undefined}
            className={`cursor-pointer rounded-corner-full px-lg py-sm text-label-sm font-semibold transition-colors ${
              activeTab === "profile"
                ? "bg-brand-primary text-on-brand"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            Mon profil
          </button>
          <span className="mx-xs h-4 w-px bg-border-secondary" />
          <button
            type="button"
            onClick={onLibrary}
            className="cursor-pointer rounded-corner-full px-lg py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            Ma bibliothèque
          </button>
          <button
            type="button"
            onClick={onCatalog}
            className="cursor-pointer rounded-corner-full px-lg py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
          >
            Catalogue
          </button>
        </nav>

        <div className="ml-auto flex items-center gap-xs sm:gap-md">
          {showAdminLink && onAdmin && (
            <button
              type="button"
              onClick={onAdmin}
              className="hidden cursor-pointer items-center gap-xs rounded-corner-full border border-brand-primary/30 bg-brand-tertiary px-md py-xs text-label-sm font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-on-brand sm:inline-flex"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Espace admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCatalog}
            className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary sm:inline-flex"
            aria-label="Rechercher un livre"
          >
            <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onCatalog}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-corner-full text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
            aria-label="Ouvrir le catalogue et le panier"
          >
            <ShoppingBag
              className="h-5 w-5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>

          <div className="hidden h-6 w-px bg-border-secondary sm:block" />

          <div className="hidden flex-col items-end leading-none md:flex">
            <span className="max-w-[140px] truncate text-label-sm font-semibold text-text-primary">
              {user.name}
            </span>
            <span className="mt-xs max-w-[160px] truncate text-video-title text-text-tertiary">
              {user.email}
            </span>
          </div>

          {/* Menu Avatar harmonisé avec l'en-tête boutique */}
          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              title={`Mon compte (${user.name || user.email})`}
              aria-label="Menu utilisateur"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-corner-full border border-brand-primary/30 bg-surface-hover transition-all hover:border-brand-primary hover:shadow-sm"
            >
              <span className="text-label-sm font-bold uppercase text-brand-primary">
                {user.name?.[0] || user.email[0] || "U"}
              </span>
              <span
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-bg"
                aria-hidden="true"
              />
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                aria-orientation="vertical"
                aria-label="Options du compte utilisateur"
                className="absolute right-0 top-full z-50 mt-2 flex w-64 flex-col gap-xs rounded-corner-lg border border-border-secondary bg-surface-bg p-sm shadow-2xl animate-rise"
              >
                <div className="border-b border-border-secondary px-md py-sm">
                  <p className="truncate text-label-sm font-semibold text-text-primary">
                    {user.name || "Lecteur"}
                  </p>
                  <p className="truncate text-video-title text-text-tertiary">
                    {user.email}
                  </p>
                  {user.role && (
                    <span className="mt-xs inline-block rounded bg-brand-tertiary px-xs py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                      {user.role}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false)
                    onSelectTab?.("overview")
                  }}
                  className="flex w-full cursor-pointer items-center gap-sm rounded-corner-md px-md py-sm text-left text-label-sm text-text-primary transition-colors hover:bg-surface-hover"
                >
                  <User className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                  <span>Mon espace lecteur</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false)
                    onLibrary()
                  }}
                  className="flex w-full cursor-pointer items-center gap-sm rounded-corner-md px-md py-sm text-left text-label-sm text-text-primary transition-colors hover:bg-surface-hover"
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                  <span>Ma bibliothèque</span>
                </button>

                {showAdminLink && onAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false)
                      onAdmin()
                    }}
                    className="flex w-full cursor-pointer items-center gap-sm rounded-corner-md px-md py-sm text-left text-label-sm font-medium text-brand-primary transition-colors hover:bg-brand-tertiary/60"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                    <span>Espace admin</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false)
                    onHome()
                  }}
                  className="flex w-full cursor-pointer items-center gap-sm rounded-corner-md px-md py-sm text-left text-label-sm text-text-primary transition-colors hover:bg-surface-hover"
                >
                  <Home className="h-4 w-4 shrink-0 text-text-tertiary" aria-hidden="true" />
                  <span>Retour à la boutique</span>
                </button>

                <div className="my-xs h-px bg-border-secondary" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false)
                    onLogout()
                  }}
                  className="flex w-full cursor-pointer items-center gap-sm rounded-corner-md px-md py-sm text-left text-label-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Se déconnecter</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
