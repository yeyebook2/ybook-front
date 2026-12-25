import type { Metadata } from "next"
import { LEGAL_DOCUMENTS } from "@/features/legal/legal-content"
import { LegalPageShell } from "@/features/legal/LegalPageShell"
import { buildPublicPageMetadata } from "@/lib/seo"

const doc = LEGAL_DOCUMENTS.contact

export const metadata: Metadata = buildPublicPageMetadata({
  title: doc.title,
  description: doc.metaDescription,
  path: doc.slug,
})

export default function ContactPage() {
  return <LegalPageShell docKey="contact" />
}
