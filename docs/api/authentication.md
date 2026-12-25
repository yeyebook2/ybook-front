# API d’authentification YéYéBook

## Configuration obligatoire

Le service utilise `NEXT_PUBLIC_API_BASE_URL` et ajoute le préfixe `/api/v1`. Sans cette variable, les opérations échouent avec un message explicite. Aucun utilisateur ou jeton de démonstration n’est créé.

## Endpoints consommés

```http
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
POST /api/v1/auth/logout-all
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
GET  /api/v1/auth/me
PUT  /api/v1/auth/me
DELETE /api/v1/auth/me
POST /api/v1/auth/change-password
```

Les requêtes utilisent `credentials: "include"`. La session doit être gérée par le backend, de préférence avec des cookies `HttpOnly`, `Secure` et une politique `SameSite` adaptée au déploiement.

## Connexion

```json
{
  "email": "aminata@example.com",
  "password": "mot-de-passe"
}
```

## Inscription

```json
{
  "email": "aminata@example.com",
  "password": "mot-de-passe",
  "first_name": "Aminata",
  "last_name": "Diallo",
  "phone": "+22890000000",
  "consents": {
    "terms": true,
    "privacy": true,
    "marketing": false
  }
}
```

`confirmPassword` est validé par le frontend, mais n’est pas envoyé.

## Réponse attendue

```json
{
  "success": true,
  "message": "Connexion réussie.",
  "user": {
    "id": "usr_123",
    "first_name": "Aminata",
    "last_name": "Diallo",
    "name": "Aminata Diallo",
    "email": "aminata@example.com",
    "role": "user"
  }
}
```

Rôles reconnus : `user`, `author`, `moderator`, `admin`, `super_admin`.

## Déconnexion de tous les appareils

```http
POST /api/v1/auth/logout-all
```

- Requête envoyée avec `credentials: "include"` et sans corps JSON (`body` omis).
- Le succès est validé sur le statut HTTP `200` (`response.ok === true`), indépendamment de la présence d'un corps JSON.
- Révoque toutes les sessions actives du compte (tous appareils confondus), y compris la session en cours.
- En cas de succès, le frontend purge l'état utilisateur local (`yeyebook-auth-user`, `ybook-user-phone` et états mémoire) puis redirige vers `/login`.
- Parallèlement, lors d'un appel à `POST /api/v1/auth/change-password`, le backend révoque automatiquement les autres appareils sous 15 minutes tout en conservant l'appareil courant connecté.

## Mot de passe oublié

```http
POST /api/v1/auth/forgot-password
```

```json
{
  "email": "aminata@example.com"
}
```

- Réponse `200` : identique que le compte existe ou non (anti-énumération). Le frontend affiche « Si un compte existe, un e-mail a été envoyé. » et rappelle la validité de 30 minutes du lien.
- Réponse `429` : trop de demandes. Le frontend affiche « Trop de demandes. Réessayez plus tard. » et active un compte à rebours si l’en-tête `Retry-After` est présent.

## Réinitialisation du mot de passe

```http
POST /api/v1/auth/reset-password
```

```json
{
  "token": "jeton-recu-par-email",
  "new_password": "nouveau-mot-de-passe"
}
```

- Consommé par la page `/reinitialiser-mot-de-passe?token=...`.
- Le nouveau mot de passe doit contenir entre `8` et `128` caractères (confirmé côté frontend via un second champ qui n’est pas envoyé).
- Réponse `200` : réinitialisation validée ; le backend déconnecte tous les appareils, le frontend purge le cache local (`yeyebook-auth-user`, `ybook-user-phone`), affiche un message de succès et redirige vers `/login`.
- Réponse `400` avec le code `INVALID_RESET_TOKEN` : le lien est expiré (30 minutes) ou déjà utilisé. Le frontend affiche un écran dédié expliquant l’erreur et proposant un bouton vers `/mot-de-passe-oublie` pour refaire une demande.
- Réponse `429` : affiche « Trop de demandes. Réessayez plus tard. ».

## Suppression du compte lecteur

```http
DELETE /api/v1/auth/me
```

```json
{
  "password": "mot-de-passe-actuel",
  "confirmation": "SUPPRIMER"
}
```

- Consommé par la zone « Supprimer mon compte » en bas de l'onglet **Mon profil** (masquée pour les comptes administrateurs).
- Envoyé avec `credentials: "include"`.
- Le bouton de confirmation reste désactivé côté frontend tant que `confirmation !== "SUPPRIMER"` ou que le mot de passe est vide.
- Réponse `200` : supprime le compte ; le frontend purge le cache local (`yeyebook-auth-user`, `ybook-user-phone`, panier local et état mémoire) puis redirige vers `/` avec le toast « Votre compte a été supprimé. ».
- Réponse `400` avec code `INVALID_PASSWORD` : affiche « Mot de passe incorrect. » sans purger la session locale.
- Réponse `400` avec code `CONFIRMATION_REQUIRED` : affiche « Tapez SUPPRIMER pour confirmer. ».
- Réponse `403` avec code `ADMIN_CANNOT_DELETE` : les comptes administrateurs ne peuvent pas être supprimés depuis le profil (la zone est masquée côté interface).
- Réponse `429` : affiche « Trop de demandes. Réessayez plus tard. ».

## Erreurs

L’API doit renvoyer un message exploitable. Codes métier recommandés : `INVALID_CREDENTIALS`, `INVALID_RESET_TOKEN`, `INVALID_PASSWORD`, `CONFIRMATION_REQUIRED`, `ADMIN_CANNOT_DELETE`, `EMAIL_ALREADY_USED`, `PHONE_ALREADY_USED`, `VALIDATION_ERROR`, `AUTH_RATE_LIMITED` et `UNAUTHENTICATED`.

Le frontend affiche les erreurs par toast et ne crée aucune session locale de remplacement.