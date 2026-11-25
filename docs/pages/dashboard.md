# Dashboard lecteur

Le dashboard est protégé par `AuthGuard`. Il s'organise en trois onglets : **Aperçu**, **Mes commandes** et **Mon profil**. Il charge exclusivement ses données depuis les endpoints de bibliothèque, de progression, de commandes et de catalogue documentés dans `docs/api/dashboard.md`.

Dans l'onglet **Aperçu**, il affiche le résumé de la bibliothèque, les lectures en cours et les recommandations uniquement lorsque l'API les fournit. En cas d'échec, il affiche un état d'erreur, propose `Réessayer` et déclenche un toast. Aucune statistique ou recommandation de démonstration n'est utilisée.

Dans l'onglet **Mon profil**, l'utilisateur peut modifier ses informations personnelles (`PUT /api/v1/auth/me`), changer son mot de passe (`POST /api/v1/auth/change-password`, ce qui déconnecte ses autres appareils sous 15 minutes tout en maintenant la session courante), et accéder au bloc **Sessions actives** pour déclencher une déconnexion de tous les appareils (`POST /api/v1/auth/logout-all`) après confirmation explicite, avec purge de la session locale et redirection vers `/login`.

La garde frontend améliore l’expérience, mais chaque endpoint privé doit contrôler la session et les autorisations côté serveur.