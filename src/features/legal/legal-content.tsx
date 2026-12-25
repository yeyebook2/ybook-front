import type { ReactNode } from "react"
import Link from "next/link"

export type LegalDocumentKey =
  | "terms"
  | "privacy"
  | "mentions"
  | "faq"
  | "contact"
  | "how-it-works"

export const FRANCOPHONE_AFRICA_COUNTRIES = [
  "Togo",
  "Bénin",
  "Côte d’Ivoire",
  "Sénégal",
  "Burkina Faso",
  "Mali",
  "Niger",
  "Cameroun",
  "Gabon",
  "Congo",
  "RD Congo",
  "Guinée",
  "Tchad",
  "Centrafrique",
  "Madagascar",
  "Burundi",
  "Rwanda",
  "Mauritanie",
  "Djibouti",
  "Comores",
  "Maroc",
  "Tunisie",
  "Algérie",
] as const

export const LEGAL_DOCUMENTS: Record<
  LegalDocumentKey,
  {
    slug: string
    navLabel: string
    title: string
    subtitle: string
    metaDescription: string
    validationPendingNote?: string
    renderContent: () => ReactNode
  }
> = {
  terms: {
    slug: "/cgv",
    navLabel: "CGV",
    title: "Conditions Générales de Vente (CGV)",
    subtitle: "Modalités d’achat et d’accès aux e-books numériques sur YéYéBook",
    metaDescription:
      "Consultez les Conditions Générales de Vente de YéYéBook : prix transparents frais inclus, accès immédiat en ligne sans téléchargement, politique de remboursement et contact.",
    validationPendingNote:
      "Document préparé pour l’ouverture de YéYéBook — en attente de validation finale par la direction (M. Ahouloumi).",
    renderContent: () => (
      <div className="space-y-xl text-label-sm leading-relaxed text-text-secondary">
        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            1. Objet et champ d’application
          </h2>
          <p>
            Les présentes Conditions Générales de Vente (CGV) régissent
            l’ensemble des achats de livres numériques (e-books) réalisés sur la
            plateforme{" "}
            <strong className="font-semibold text-text-primary">
              YéYéBook (www.yeyebook.africa)
            </strong>
            . Toute commande validée implique l’acceptation sans réserve des
            présentes conditions.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            2. Prix transparents et paiement sécurisé
          </h2>
          <p>
            Les prix des ouvrages sont indiqués en Francs CFA (FCFA).{" "}
            <strong className="font-semibold text-text-primary">
              Le prix affiché est le prix effectivement payé, tous frais inclus
            </strong>{" "}
            : aucun frais caché n’est ajouté au moment du règlement.
          </p>
          <p>
            Le paiement s’effectue en ligne au comptant par Mobile Money (Orange
            Money, MTN MoMo, Wave, Moov Money selon disponibilité) ou par carte
            bancaire via la passerelle agréée{" "}
            <strong className="font-semibold text-text-primary">FedaPay</strong>.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            3. Accès immédiat et lecture exclusivement en ligne
          </h2>
          <p>
            Dès confirmation du paiement,{" "}
            <strong className="font-semibold text-text-primary">
              le livre numérique est accessible immédiatement
            </strong>{" "}
            dans la rubrique « Ma bibliothèque » de votre compte YéYéBook.
          </p>
          <p>
            <strong className="font-semibold text-text-primary">
              La lecture se fait uniquement en ligne
            </strong>{" "}
            depuis votre navigateur (téléphone, tablette ou ordinateur) via le
            lecteur sécurisé YéYéBook,{" "}
            <strong className="font-semibold text-text-primary">
              sans téléchargement de fichier
            </strong>
            . Une connexion internet est nécessaire pour ouvrir et consulter vos
            ouvrages.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            4. Remboursement et droit de rétractation
          </h2>
          <p>
            S’agissant de contenus numériques mis à disposition immédiatement
            après le paiement,{" "}
            <strong className="font-semibold text-text-primary">
              aucun remboursement n’est accordé une fois le livre ouvert, sauf en
              cas de problème technique
            </strong>{" "}
            avéré empêchant la lecture normale de l’ouvrage.
          </p>
          <p>
            En cas de difficulté d’accès ou d’incident technique lors de la
            lecture ou du paiement, contactez notre équipe afin que nous
            puissions rétablir l’accès ou procéder au remboursement le cas
            échéant.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            5. Propriété intellectuelle et protection par filigrane
          </h2>
          <p>
            Tous les livres proposés sur YéYéBook sont protégés par le droit
            d’auteur. L’achat confère un droit de lecture personnel, privé et
            non transférable. Toute reproduction, capture systématique,
            redistribution ou partage public est strictement interdit. Un
            filigrane discret comportant votre identifiant est affiché dans le
            lecteur afin de protéger les auteurs.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            6. Service client et contact
          </h2>
          <p>
            Pour toute question relative à une commande, un accès ou une demande
            d’assistance technique, écrivez-nous à{" "}
            <a
              href="mailto:contact@yeyebook.africa"
              className="font-semibold text-brand-primary hover:underline"
            >
              contact@yeyebook.africa
            </a>
            .
          </p>
        </section>
      </div>
    ),
  },

  privacy: {
    slug: "/confidentialite",
    navLabel: "Confidentialité",
    title: "Politique de Confidentialité",
    subtitle: "Comment YéYéBook collecte, protège et traite vos données personnelles",
    metaDescription:
      "Politique de confidentialité YéYéBook : données collectées (nom, e-mail, téléphone, achats, progression), paiements sécurisés via FedaPay, suppression de compte et contact.",
    validationPendingNote:
      "Document préparé pour l’ouverture de YéYéBook — en attente de validation finale par la direction (M. Ahouloumi).",
    renderContent: () => (
      <div className="space-y-xl text-label-sm leading-relaxed text-text-secondary">
        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            1. Données personnelles collectées
          </h2>
          <p>
            Pour créer votre compte, traiter vos commandes et assurer votre
            confort de lecture, YéYéBook collecte uniquement les données
            nécessaires au service :
          </p>
          <ul className="list-disc space-y-xs pl-xl">
            <li>
              <strong className="font-medium text-text-primary">
                Identité et contact :
              </strong>{" "}
              nom, prénom, adresse e-mail et numéro de téléphone ;
            </li>
            <li>
              <strong className="font-medium text-text-primary">
                Historique d’achats :
              </strong>{" "}
              commandes passées, ouvrages acquis et statut des transactions ;
            </li>
            <li>
              <strong className="font-medium text-text-primary">
                Progression de lecture :
              </strong>{" "}
              position enregistrée dans vos e-books pour reprendre exactement où
              vous vous êtes arrêté·e.
            </li>
          </ul>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            2. Paiements gérés par FedaPay
          </h2>
          <p>
            L’ensemble des transactions financières est traité exclusivement par
            notre prestataire de paiement agréé{" "}
            <strong className="font-semibold text-text-primary">FedaPay</strong>{" "}
            via une connexion chiffrée (HTTPS / TLS).{" "}
            <strong className="font-semibold text-text-primary">
              YéYéBook ne voit, ne reçoit et ne stocke jamais vos codes secrets
              Mobile Money ni vos numéros de carte bancaire.
            </strong>
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            3. Finalités et confidentialité
          </h2>
          <p>
            Vos données servent uniquement à gérer votre compte lecteur, vous
            donner accès à votre bibliothèque, synchroniser votre progression de
            lecture, personnaliser le filigrane de protection et vous envoyer
            les e-mails essentiels (bienvenue, reçu d’achat, réinitialisation
            de mot de passe).
          </p>
          <p>
            YéYéBook ne vend, ne loue et ne cède jamais vos données personnelles
            à des tiers à des fins commerciales.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            4. Vos droits et suppression de compte
          </h2>
          <p>
            Vous pouvez consulter et mettre à jour vos informations à tout
            moment depuis votre espace « Mon profil ».
          </p>
          <p>
            Vous pouvez également{" "}
            <strong className="font-semibold text-text-primary">
              supprimer définitivement votre compte depuis la page « Mon profil »
            </strong>{" "}
            (rubrique « Supprimer mon compte »). La suppression efface vos
            informations personnelles et met fin à l’accès à votre bibliothèque
            d’ouvrages numériques. Vous pouvez aussi exercer vos droits d’accès,
            de rectification ou de suppression en nous contactant par e-mail.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            5. Contact données personnelles
          </h2>
          <p>
            Pour toute question sur la confidentialité de vos données ou pour
            exercer vos droits, contactez-nous à{" "}
            <a
              href="mailto:contact@yeyebook.africa"
              className="font-semibold text-brand-primary hover:underline"
            >
              contact@yeyebook.africa
            </a>
            .
          </p>
        </section>
      </div>
    ),
  },

  mentions: {
    slug: "/mentions-legales",
    navLabel: "Mentions légales",
    title: "Mentions Légales",
    subtitle: "Informations réglementaires relatives au site www.yeyebook.africa",
    metaDescription:
      "Mentions légales de YéYéBook (www.yeyebook.africa) : éditeur du site à Lomé (Togo), contact et hébergeurs Vercel et Hostinger.",
    validationPendingNote:
      "Les informations d’identification complète de l’éditeur (raison sociale, forme juridique, directeur de publication, adresse postale précise) doivent être confirmées et validées par M. Ahouloumi avant la mise en ligne officielle.",
    renderContent: () => (
      <div className="space-y-xl text-label-sm leading-relaxed text-text-secondary">
        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            1. Éditeur du site
          </h2>
          <p>
            Le site{" "}
            <strong className="font-semibold text-text-primary">
              www.yeyebook.africa
            </strong>{" "}
            est édité par{" "}
            <strong className="font-semibold text-text-primary">
              YéYéBook
            </strong>
            .
          </p>
          <div className="rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-lg space-y-xs">
            <p>
              <strong className="text-text-primary">Nom commercial :</strong>{" "}
              YéYéBook
            </p>
            <p>
              <strong className="text-text-primary">
                Raison sociale / Directeur de publication :
              </strong>{" "}
              <span className="italic text-text-tertiary">
                Informations légales de l’éditeur à compléter et valider par M.
                Ahouloumi
              </span>
            </p>
            <p>
              <strong className="text-text-primary">Adresse :</strong> Lomé,
              Togo{" "}
              <span className="italic text-text-tertiary">
                (adresse postale complète à confirmer)
              </span>
            </p>
            <p>
              <strong className="text-text-primary">Contact :</strong>{" "}
              <a
                href="mailto:contact@yeyebook.africa"
                className="font-semibold text-brand-primary hover:underline"
              >
                contact@yeyebook.africa
              </a>
            </p>
          </div>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            2. Hébergement
          </h2>
          <div className="grid gap-md sm:grid-cols-2">
            <div className="rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-lg space-y-xs">
              <h3 className="font-semibold text-text-primary">
                Site web (interface publique)
              </h3>
              <p className="font-medium text-text-primary">Vercel Inc.</p>
              <p>
                440 N Barranca Ave #4133
                <br />
                Covina, CA 91723, États-Unis
              </p>
              <p>
                <a
                  href="https://vercel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-primary hover:underline"
                >
                  https://vercel.com
                </a>
              </p>
            </div>

            <div className="rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-lg space-y-xs">
              <h3 className="font-semibold text-text-primary">
                API et services serveur
              </h3>
              <p className="font-medium text-text-primary">
                Hostinger International Ltd.
              </p>
              <p>
                61 Lordou Vironos Street
                <br />
                6023 Larnaca, Chypre
              </p>
              <p>
                <a
                  href="https://www.hostinger.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-primary hover:underline"
                >
                  https://www.hostinger.com
                </a>
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            3. Propriété intellectuelle
          </h2>
          <p>
            La marque YéYéBook, le logo, la charte graphique, le code et les
            contenus éditoriaux du site ainsi que l’ensemble des e-books
            proposés au catalogue sont protégés par les lois relatives à la
            propriété intellectuelle. Toute reproduction ou utilisation sans
            autorisation écrite préalable est interdite.
          </p>
        </section>

        <section className="space-y-xs">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            4. Données personnelles et cookies
          </h2>
          <p>
            Les modalités de traitement des données personnelles sont détaillées
            dans notre{" "}
            <Link
              href="/confidentialite"
              className="font-semibold text-brand-primary hover:underline"
            >
              Politique de confidentialité
            </Link>
            . Les cookies techniques utilisés servent exclusivement à la gestion
            sécurisée de votre session lecteur.
          </p>
        </section>
      </div>
    ),
  },

  faq: {
    slug: "/faq",
    navLabel: "FAQ",
    title: "Foire Aux Questions & Comment ça marche",
    subtitle:
      "Tout savoir pour acheter et lire vos e-books africains francophones sur YéYéBook",
    metaDescription:
      "Questions fréquentes sur YéYéBook : comment acheter un e-book par Mobile Money, lire en ligne sans application, reprendre sa lecture et contacter le support.",
    renderContent: () => (
      <div className="space-y-2xl text-label-sm leading-relaxed text-text-secondary">
        <section className="space-y-md">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            Comment ça marche en 3 étapes
          </h2>
          <div className="grid gap-md sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Choisissez vos lectures",
                body: "Parcourez le catalogue d’e-books d’auteurs africains francophones (romans, poésie, contes, essais).",
              },
              {
                step: "2",
                title: "Payez simplement",
                body: "Réglez en FCFA (frais inclus) par Mobile Money ou carte bancaire via la passerelle sécurisée FedaPay.",
              },
              {
                step: "3",
                title: "Lisez immédiatement",
                body: "Votre livre apparaît tout de suite dans « Ma bibliothèque » pour une lecture en ligne sur tous vos écrans.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-lg"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-corner-full bg-brand-primary text-video-title font-bold text-on-brand">
                  {item.step}
                </span>
                <h3 className="mt-md font-semibold text-text-primary">
                  {item.title}
                </h3>
                <p className="mt-xs text-label-sm text-text-secondary">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-lg">
          <h2 className="font-serif text-heading font-semibold text-text-primary">
            Questions fréquentes
          </h2>

          <div className="space-y-xs">
            <h3 className="font-semibold text-text-primary">
              Comment accéder à mes livres achetés ?
            </h3>
            <p>
              Connectez-vous à votre compte YéYéBook puis ouvrez « Ma
              bibliothèque ». Chaque livre acheté y est immédiatement disponible
              dès confirmation du paiement.
            </p>
          </div>

          <div className="space-y-xs">
            <h3 className="font-semibold text-text-primary">
              Puis-je télécharger les fichiers e-books ?
            </h3>
            <p>
              Non. Pour protéger les droits des auteurs, la lecture s’effectue
              exclusivement en ligne dans le lecteur sécurisé YéYéBook, depuis
              votre navigateur (téléphone, tablette ou ordinateur), sans
              application à installer.
            </p>
          </div>

          <div className="space-y-xs">
            <h3 className="font-semibold text-text-primary">
              Y a-t-il des frais supplémentaires au paiement ?
            </h3>
            <p>
              Non. Le prix affiché en FCFA sur chaque fiche livre est le prix
              final payé, frais inclus.
            </p>
          </div>

          <div className="space-y-xs">
            <h3 className="font-semibold text-text-primary">
              Quels moyens de paiement sont acceptés ?
            </h3>
            <p>
              Les paiements sont gérés par FedaPay : Mobile Money (Orange Money,
              MTN MoMo, Wave, Moov Money selon les pays) ainsi que les cartes
              Visa et Mastercard.
            </p>
          </div>

          <div className="space-y-xs">
            <h3 className="font-semibold text-text-primary">
              Que se passe-t-il si mon paiement est interrompu ?
            </h3>
            <p>
              Une commande en attente expire automatiquement si le paiement
              n’est pas validé. Aucun montant n’est débité sans votre validation
              sur votre téléphone ou carte.
            </p>
          </div>
        </section>
      </div>
    ),
  },

  contact: {
    slug: "/contact",
    navLabel: "Contact",
    title: "Contactez YéYéBook",
    subtitle:
      "Une question sur une commande, un livre ou une publication ? Notre équipe basée à Lomé vous répond.",
    metaDescription:
      "Contactez l’équipe YéYéBook à Lomé (Togo) par e-mail à contact@yeyebook.africa pour toute question sur vos achats, votre bibliothèque ou la publication d’ouvrages.",
    renderContent: () => (
      <div className="space-y-xl text-label-sm leading-relaxed text-text-secondary">
        <p>
          Pour toute question concernant un achat, un problème technique sur un
          livre, la gestion de votre compte, ou si vous êtes auteur ou maison
          d’édition et souhaitez publier sur YéYéBook, contactez notre équipe :
        </p>

        <div className="rounded-corner-lg border border-border-secondary bg-surface-secondary-bg p-xl space-y-md">
          <div>
            <p className="text-video-title font-semibold uppercase tracking-wider text-text-tertiary">
              E-mail d’assistance
            </p>
            <a
              href="mailto:contact@yeyebook.africa"
              className="mt-xs inline-block font-serif text-heading font-bold text-brand-primary hover:underline"
            >
              contact@yeyebook.africa
            </a>
          </div>

          <div>
            <p className="text-video-title font-semibold uppercase tracking-wider text-text-tertiary">
              Horaires d’écoute
            </p>
            <p className="mt-xs text-text-primary">
              Du lundi au samedi, de 8h à 19h (GMT).
            </p>
          </div>

          <div>
            <p className="text-video-title font-semibold uppercase tracking-wider text-text-tertiary">
              Localisation &amp; zone desservie
            </p>
            <p className="mt-xs text-text-primary">
              Lomé, Togo — Plateforme accessible dans toute l’Afrique
              francophone ({FRANCOPHONE_AFRICA_COUNTRIES.join(", ")}).
            </p>
          </div>
        </div>

        <p>
          Pour accélérer le traitement en cas de question sur une commande,
          pensez à indiquer l’adresse e-mail de votre compte ainsi que la
          référence de la commande concernée.
        </p>
      </div>
    ),
  },

  "how-it-works": {
    slug: "/faq",
    navLabel: "Comment ça marche",
    title: "Comment ça marche",
    subtitle: "Votre expérience de lecture numérique sur YéYéBook",
    metaDescription:
      "Découvrez comment choisir, acheter par Mobile Money et lire immédiatement vos e-books africains francophones sur YéYéBook.",
    renderContent: () => LEGAL_DOCUMENTS.faq.renderContent(),
  },
}
