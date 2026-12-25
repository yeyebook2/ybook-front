# Pages légales, aide et référencement (SEO)

## Routes publiques dédiées

Les pages légales et d'information sont servies sur des routes Next.js App Router dédiées, reliées depuis le pied de page de la boutique (`src/App.tsx`) et depuis les cases de consentement d'inscription (`RegisterForm.tsx`) :

- `/cgv` — **Conditions Générales de Vente** : prix affiché = prix payé (frais inclus, en FCFA), accès immédiat après paiement FedaPay, lecture exclusivement en ligne sans téléchargement, absence de remboursement une fois le livre ouvert sauf problème technique, contact `contact@yeyebook.africa`.
- `/confidentialite` — **Politique de confidentialité** : données collectées (nom, e-mail, téléphone, achats, progression de lecture), paiements gérés intégralement par FedaPay (sans accès aux codes Mobile Money), suppression du compte depuis *Mon profil*, contact `contact@yeyebook.africa`.
- `/mentions-legales` — **Mentions légales** : éditeur du site (encart de validation en attente des informations définitives de M. Ahouloumi), adresse à Lomé (Togo), contact `contact@yeyebook.africa`, hébergeurs (**Vercel Inc.** pour le site web, **Hostinger International Ltd.** pour l'API).
- `/faq` — **FAQ & Comment ça marche**.
- `/contact` — **Contact** (`contact@yeyebook.africa`, Lomé, Togo).

> [!IMPORTANT]
> Le contenu des pages légales (`/cgv`, `/confidentialite`, `/mentions-legales`) et les informations d'identification complète de l'éditeur doivent être validés par M. Ahouloumi avant l'ouverture publique officielle.

## Référencement Google & Open Graph

- `/robots.txt` (`src/app/robots.ts`) : autorise l'indexation des pages publiques, bloque les routes privées/transactionnelles (`/admin`, `/yeye-admin-admin`, `/compte`, `/dashboard`, `/library`, `/checkout`, `/confirmation`, `/reinitialiser-mot-de-passe`, `/mot-de-passe-oublie`, `/login`, `/register`, `/lecture`, `/reader`, `/api`) et déclare `Sitemap: https://www.yeyebook.africa/sitemap.xml`.
- `/sitemap.xml` (`src/app/sitemap.ts`) : rendu dynamiquement (`force-dynamic`), inclut les pages publiques (`/`, `/catalog`, `/faq`, `/contact`, `/cgv`, `/confidentialite`, `/mentions-legales`) ainsi qu'une entrée par livre publié récupéré depuis `GET /api/v1/books` avec repli gracieux en cas d'indisponibilité de l'API.
- `/books/[slug]` (`src/app/books/[slug]/page.tsx` + `src/lib/seo.ts`) : `generateMetadata` interroge `GET /api/v1/books/{slug}` côté serveur pour renseigner `<title>`, `<meta name="description">` (résumé tronqué proprement), `alternates.canonical`, les balises Open Graph (`og:title`, `og:description`, `og:image` pointant vers la couverture) et Twitter Card pour les aperçus WhatsApp / Facebook / X.
