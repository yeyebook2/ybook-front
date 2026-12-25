# Dashboard lecteur

Le dashboard est protégé par `AuthGuard`. Il s'organise en trois onglets : **Aperçu**, **Mes commandes** et **Mon profil**. Il charge exclusivement ses données depuis les endpoints de bibliothèque, de progression, de commandes et de catalogue documentés dans `docs/api/dashboard.md`.

## En-tête et navigation admin

L'en-tête (`DashboardHeader`) reprend le menu avatar interactif de la boutique (initiale, nom, e-mail, rôle, accès rapide à *Mon espace lecteur*, *Ma bibliothèque*, *Retour à la boutique* et *Se déconnecter*). Lorsque l'utilisateur retourné par `GET /api/v1/auth/me` possède un rôle d'administration (`admin`, `super_admin`, `moderator` ou `is_admin: true`), un bouton dédié **Espace admin** s'affiche dans l'en-tête, dans le menu avatar ainsi que dans la barre d'onglets rapide mobile.

## Onglet Aperçu

Dans l'onglet **Aperçu**, il affiche le résumé de la bibliothèque, les lectures en cours et les recommandations uniquement lorsque l'API les fournit. En cas d'échec, il affiche un état d'erreur, propose `Réessayer` et déclenche un toast. Aucune statistique ou recommandation de démonstration n'est utilisée.

## Onglet Mon profil

Dans l'onglet **Mon profil**, l'utilisateur peut :

- modifier ses informations personnelles (`PUT /api/v1/auth/me`) ;
- changer son mot de passe (`POST /api/v1/auth/change-password`, ce qui déconnecte ses autres appareils sous 15 minutes tout en maintenant la session courante) ;
- utiliser le bloc **Sessions actives** pour déclencher une déconnexion de tous les appareils (`POST /api/v1/auth/logout-all`) après confirmation explicite, avec purge de la session locale et redirection vers `/login` ;
- pour les comptes non administrateurs uniquement, utiliser la zone **Supprimer mon compte** en bas de page (`DELETE /api/v1/auth/me`) avec fenêtre de confirmation exigeant le mot de passe actuel et la saisie exacte du mot `SUPPRIMER`, purgeant le cache local et redirigeant vers `/` avec le message « Votre compte a été supprimé. ».

La garde frontend améliore l’expérience, mais chaque endpoint privé doit contrôler la session et les autorisations côté serveur.
