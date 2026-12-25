import Link from "next/link"
import { ArrowLeft, Info } from "lucide-react"

import { Wordmark } from "@/components/brand/Wordmark"
import {
  FRANCOPHONE_AFRICA_COUNTRIES,
  LEGAL_DOCUMENTS,
  type LegalDocumentKey,
} from "./legal-content"

const LEGAL_NAV_KEYS: Array<Exclude<LegalDocumentKey, "how-it-works">> = [
  "terms",
  "privacy",
  "mentions",
  "faq",
  "contact",
]

type LegalPageShellProps = {
  docKey: Exclude<LegalDocumentKey, "how-it-works">
}

export function LegalPageShell({ docKey }: LegalPageShellProps) {
  const doc = LEGAL_DOCUMENTS[docKey]

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-surface-secondary-bg text-text-primary">
      <a
        href="#legal-main"
        className="skip-link rounded-corner-md bg-brand-primary text-label-sm font-semibold text-on-brand"
      >
        Aller au contenu principal
      </a>

      <header className="sticky top-0 z-30 border-b border-border-secondary bg-surface-bg/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] w-full max-w-[1320px] items-center justify-between gap-md px-lg sm:px-xl md:px-2xl">
          <Link
            href="/"
            className="shrink-0 transition-opacity hover:opacity-80"
            aria-label="YéYéBook — accueil"
          >
            <Wordmark className="h-8 w-auto" />
          </Link>

          <nav
            className="flex items-center gap-xs sm:gap-sm"
            aria-label="Navigation principale"
          >
            <Link
              href="/"
              className="rounded-corner-full px-md py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              Accueil
            </Link>
            <Link
              href="/catalog"
              className="rounded-corner-full px-md py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary"
            >
              Catalogue
            </Link>
            <Link
              href="/contact"
              className="hidden rounded-corner-full px-md py-sm text-label-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary sm:inline-flex"
            >
              Contact
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="legal-main"
        className="mx-auto flex w-full max-w-[900px] flex-1 flex-col gap-2xl px-lg py-2xl sm:px-xl sm:py-3xl md:px-2xl"
      >
        <div className="flex flex-col gap-md">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-xs text-label-sm font-medium text-text-secondary transition-colors hover:text-brand-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour à l’accueil
          </Link>

          <nav
            className="flex items-center gap-xs overflow-x-auto pb-xs"
            aria-label="Pages légales et d’aide"
          >
            {LEGAL_NAV_KEYS.map((key) => {
              const item = LEGAL_DOCUMENTS[key]
              const active = key === docKey
              return (
                <Link
                  key={key}
                  href={item.slug}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-corner-full px-lg py-xs text-label-sm font-medium transition-colors ${
                    active
                      ? "bg-brand-primary font-semibold text-on-brand"
                      : "border border-border-secondary bg-surface-bg text-text-secondary hover:border-brand-primary hover:text-text-primary"
                  }`}
                >
                  {item.navLabel}
                </Link>
              )
            })}
          </nav>

          <div className="space-y-xs pt-xs">
            <h1 className="font-serif text-[28px] font-bold leading-tight tracking-tight text-text-primary sm:text-[36px]">
              {doc.title}
            </h1>
            <p className="text-label text-text-secondary">{doc.subtitle}</p>
          </div>
        </div>

        {doc.validationPendingNote && (
          <div
            role="note"
            className="flex items-start gap-md rounded-corner-lg border border-amber-300/70 bg-amber-50/90 p-lg text-label-sm text-amber-950"
          >
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>{doc.validationPendingNote}</p>
          </div>
        )}

        <article className="rounded-corner-xl border border-border-secondary bg-surface-bg p-xl shadow-xs sm:p-2xl md:p-3xl">
          {doc.renderContent()}
        </article>
      </main>

      <footer className="mt-auto rounded-t-corner-xl bg-[#1a0f0c] text-white/70">
        <div className="mx-auto grid max-w-[1320px] gap-2xl px-xl py-3xl md:grid-cols-4 md:px-2xl">
          <div className="flex flex-col gap-md">
            <Wordmark className="h-8 w-8 object-contain" tone="light" />
            <p className="max-w-[30ch] font-serif text-label leading-snug text-white/90">
              Le nouveau souffle de la littérature africaine.
            </p>
          </div>

          <div>
            <h2 className="mb-md font-semibold text-white">Navigation</h2>
            <ul className="flex flex-col gap-sm text-label-sm">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Accueil
                </Link>
              </li>
              <li>
                <Link
                  href="/catalog"
                  className="transition-colors hover:text-white"
                >
                  Catalogue
                </Link>
              </li>
              <li>
                <Link
                  href="/library"
                  className="transition-colors hover:text-white"
                >
                  Ma bibliothèque
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-md font-semibold text-white">Aide &amp; Légal</h2>
            <ul className="flex flex-col gap-sm text-label-sm">
              <li>
                <Link href="/faq" className="transition-colors hover:text-white">
                  Comment ça marche &amp; FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="transition-colors hover:text-white"
                >
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/cgv" className="transition-colors hover:text-white">
                  Conditions générales de vente (CGV)
                </Link>
              </li>
              <li>
                <Link
                  href="/confidentialite"
                  className="transition-colors hover:text-white"
                >
                  Politique de confidentialité
                </Link>
              </li>
              <li>
                <Link
                  href="/mentions-legales"
                  className="transition-colors hover:text-white"
                >
                  Mentions légales
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-md font-semibold text-white">YéYéBook</h2>
            <div className="mb-md flex flex-col gap-xs text-label-sm">
              <a
                href="https://www.yeyebook.africa"
                className="text-white/85 transition-colors hover:text-white"
              >
                yeyebook.africa
              </a>
              <a
                href="mailto:contact@yeyebook.africa"
                className="text-white/60 transition-colors hover:text-white"
              >
                contact@yeyebook.africa
              </a>
            </div>
            <p className="text-video-title text-white/40">
              © 2026 YéYéBook (yeyebook.africa) · Tous droits réservés
            </p>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-sm px-xl py-xl md:px-2xl">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
              Disponible en Afrique francophone
            </span>
            <ul
              className="flex flex-wrap items-center gap-x-md gap-y-xs text-video-title text-white/55"
              aria-label="Pays d’Afrique francophone desservis"
            >
              {FRANCOPHONE_AFRICA_COUNTRIES.map((country, idx) => (
                <li
                  key={country}
                  className={
                    idx === 0 ? "font-semibold text-white/90" : "text-white/55"
                  }
                >
                  {idx > 0 && (
                    <span className="mr-md text-white/25" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {country}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
