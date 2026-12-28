# API Panier

## Endpoints consommés

```http
GET    /api/v1/cart
POST   /api/v1/cart/items
DELETE /api/v1/cart/items/{book_id}
DELETE /api/v1/cart/clear
```

## Comportement invité vs compte connecté

- **Visiteur non connecté (invité)** : le panier est stocké uniquement sous la clé locale `yeyebook-cart` et n'est jamais contaminé par un compte authentifié.
- **Connexion (`login` / `register` / reprise de session)** : le frontend recharge le panier du compte depuis `GET /api/v1/cart` (`credentials: "include"`). Si le visiteur avait ajouté des articles avant de se connecter, ils sont fusionnés dans le panier du compte et le panier invité local est aussitôt purgé. Si l'endpoint `/api/v1/cart` répond `404`/`405`/`501`, un stockage isolé par utilisateur (`yeyebook-cart-user-<id>`) sert de repli sans jamais écrire dans `yeyebook-cart`.
- **Déconnexion (`logout`, `logout-all`, suppression de compte, expiration de session)** : le panier en mémoire, le badge compteur, toutes les clés locales de panier (`yeyebook-cart` et `yeyebook-cart-user-*`), le profil en cache, le téléphone, la progression locale, la bibliothèque et les reçus de transaction en `sessionStorage` sont immédiatement vidés afin de protéger la confidentialité sur un appareil partagé.
