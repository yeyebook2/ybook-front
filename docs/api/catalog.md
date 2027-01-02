# API Catalogue

## Endpoint

```http
GET /api/v1/books
```

La configuration `NEXT_PUBLIC_API_BASE_URL` est obligatoire. Le catalogue ne possède plus de source locale de données.

## Paramètres

```text
page
limit
search
category
min_price
max_price
rating
language
sort_by
sort_order
```

Les tris utilisés sont `relevance`, `popularity`, `rating`, `published_at` et `price`. Le filtre de date existe dans l’interface, mais son paramètre serveur doit encore être confirmé.

## Réponse attendue

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "limit": 8,
  "total_pages": 1,
  "facets": {
    "categories": [],
    "languages": []
  }
}
```

L’adaptateur accepte également `books`, `cover` ou `cover_url`, `price` ou `price_fcfa`, `rating` ou `average_rating`, et `reviews` ou `reviews_count`.

## Erreurs

En cas d’échec, `useCatalog` vide les résultats, affiche l’état d’erreur avec `Réessayer` et transmet le message au toast global. Aucune liste de livres n’est fabriquée localement.

## Catégories publiques

```http
GET /api/v1/categories
```

Renvoie uniquement les catégories qui comptent au moins un livre publié (`books_count >= 1`) :

```json
{
  "success": true,
  "items": [
    {
      "id": "uuid",
      "name": "Informatique",
      "slug": "informatique",
      "description": null,
      "books_count": 3
    }
  ]
}
```

Utilisé pour les filtres du catalogue (`CatalogFilters`) et la section « Catégories populaires » de la page d'accueil. En cas de liste vide ou d'erreur, aucune catégorie codée en dur n'est affichée.
