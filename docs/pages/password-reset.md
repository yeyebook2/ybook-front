# Pages Mot de passe oublié & Réinitialisation

Les deux parcours sont implémentés comme des routes App Router autonomes (avec `<Suspense>` autour de `useSearchParams`) réutilisant `AuthShell`, `FormField`, `PasswordField`, `AuthSubmitButton` et `Toast`.

## 1. Mot de passe oublié (`/mot-de-passe-oublie`)

- **Route :** `src/app/mot-de-passe-oublie/page.tsx` → `ForgotPasswordPage` + `ForgotPasswordForm`.
- **Navigation :** accessible depuis le lien « Mot de passe oublié ? » de `/login` (pré-remplit l’adresse e-mail si `?email=...` est présent) et depuis les écrans d’erreur de `/reinitialiser-mot-de-passe`.
- **API :** `POST /api/v1/auth/forgot-password` avec `{ "email": "..." }`.
- **États gérés :**
  - Validation locale de l’adresse e-mail avant soumission.
  - État de chargement (bouton désactivé + spinner).
  - État de confirmation après `200 OK` : affiche le message neutre anti-énumération (« Si un compte existe, un e-mail a été envoyé. »), rappelle la validité de 30 minutes du lien et permet soit de retourner vers `/login`, soit d’essayer une autre adresse e-mail.
  - État d’erreur (`429` → « Trop de demandes. Réessayez plus tard. » avec compte à rebours si `Retry-After` est renvoyé, erreur réseau ou serveur).

## 2. Réinitialiser le mot de passe (`/reinitialiser-mot-de-passe`)

- **Route :** `src/app/reinitialiser-mot-de-passe/page.tsx` → `ResetPasswordPage` + `ResetPasswordForm` (`robots: noindex, nofollow`).
- **Paramètre URL :** lit `token` dans `?token=...` (lien envoyé par l’e-mail transactionnel backend).
- **API :** `POST /api/v1/auth/reset-password` avec `{ "token": "...", "new_password": "..." }`.
- **États gérés :**
  - **Jeton absent dans l’URL :** écran explicite indiquant que le lien est incomplet/invalide, avec bouton « Faire une nouvelle demande » vers `/mot-de-passe-oublie`.
  - **Formulaire :** champ « Nouveau mot de passe » (`8` à `128` caractères) + champ « Confirmer le nouveau mot de passe », validation locale avant appel API, rappel que tous les appareils seront déconnectés.
  - **Succès (`200 OK`) :** purge du cache auth local (`clearLocalAuthCache()`), affichage d’un message de succès, mise en file d’un toast (`pending-toast`), redirection automatique vers `/login` et bouton immédiat « Se connecter maintenant ».
  - **Lien expiré ou déjà utilisé (`400` `INVALID_RESET_TOKEN`) :** écran dédié affichant le message d’erreur et proposant un bouton « Refaire une demande » vers `/mot-de-passe-oublie`.
  - **Erreurs `422` / `429` / réseau :** affichage inline (`role="alert"`) + toast sans perdre le formulaire ni le jeton.
