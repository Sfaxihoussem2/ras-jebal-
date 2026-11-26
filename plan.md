# Plan d’implémentation — RAS JEBEL DIGITAL

## Périmètre retenu

Construire une première version réellement navigable de la plateforme locale avec une homepage premium, un annuaire `/commerces`, une fiche `/commerces/:slug`, un marketplace `/marketplace`, une fiche `/produits/:slug`, une recherche globale, les surfaces UI de favoris et de panier, une UI multilingue arabe/français/anglais et des états de données honnêtes. La persistance des favoris, du panier, des réservations et des files reste hors de ce premier périmètre tant que les flux métier ne sont pas confirmés. Les données publiques déjà collectées dans `/home/ubuntu/ras_jebel_deliverables` seront importées dans les tables MySQL gérées du projet. Le front ne fera pas passer de listes codées en dur pour des données de production : il interrogera les procédures tRPC du serveur, avec un état de repli explicite lorsque la base est indisponible.

## Architecture et structure

- `drizzle/schema.ts` : tables `categories`, `businesses`, `products`, `services`, `catalogues` et leurs types inférés, en complément de `users`.
- `server/db.ts` : accès lazy à la base et requêtes paginées/recherchables.
- `server/routers.ts` : procédures publiques `catalog.stats`, `catalog.categories`, `catalog.businesses`, `catalog.businessBySlug`, `catalog.products`, `catalog.productBySlug`, `catalog.services`, `catalog.catalogues` et `catalog.search`.
- `server/seed.ts` + `server/seed-data.json` : import idempotent du snapshot public vérifié du 5 novembre 2026, sans écraser les modifications utilisateur.
- `client/src/components/marketplace.tsx` : composants réutilisables du design system.
- `client/src/pages/Home.tsx`, `Commerces.tsx`, `BusinessDetail.tsx`, `Marketplace.tsx`, `ProductDetail.tsx` : écrans fonctionnels et responsives.
- `client/src/lib/i18n.ts` : textes structurés arabe/français/anglais et direction RTL/LTR.
- `public/manus-routes.json` : manifeste des routes publiques et dynamiques.

## Direction artistique choisie

### Style retenu — “Méditerranée éditoriale, commerce de proximité premium”

Probabilités alternatives : Swiss commerce utilitaire 0,07; néo-souk digital très coloré 0,06; dashboard SaaS neutre 0,04. Le choix retenu combine une base très claire et typographique avec des touches teal/orange inspirées des marchés méditerranéens, sans décoration gratuite.

- **Mouvement** : modernisme éditorial méditerranéen, avec une grille asymétrique légère et des blocs de contenu respirants.
- **Principes** : confiance d’abord; proximité visible; vérité des données; actions courtes et tactiles.
- **Philosophie couleur** : bleu encre `#102A43` pour la confiance, teal `#0F766E` pour l’activité locale, orange mandarine `#E66A2C` pour les offres, sable `#F6F3EE` pour réchauffer les fonds, blanc pour la lisibilité.
- **Paradigme de mise en page** : navigation dense en haut, hero en deux colonnes, sections à défilement horizontal pour les catégories et cartes, détails avec rail latéral d’actions.
- **Signatures visuelles** : monogramme RJ dans un cercle, motif de “points reliés” discret sur le hero, pastilles d’état très lisibles.
- **Interaction** : chaque carte a une action principale claire; les filtres sont persistants sur desktop et deviennent un drawer sur mobile; les feedbacks utilisent toast et micro-animation plutôt que des changements brusques.
- **Animation** : hover doux, entrée par fondu/décalage inférieur, respect de `prefers-reduced-motion`, aucune animation bloquante.
- **Typographie** : `Plus Jakarta Sans` pour l’interface latine et `Noto Sans Arabic` pour l’arabe, avec titres compacts et corps généreux.
- **Essence de marque** : la place de marché locale qui rapproche les habitants de Ras Jebel des commerces et services fiables; personnalité : utile, chaleureuse, précise.
- **Voix** : headlines directes (“Tout Ras Jebel, à portée de main.”), CTA concrets (“Explorer les commerces”, “Voir les offres locales”).
- **Wordmark** : logotype en capitales avec le monogramme RJ formé par deux arcs, rappelant une route et une colline.
- **Couleur propriétaire** : teal “Ras Jebel Coast” `#0F766E`.

## Flux de données

Les pages publiques utilisent tRPC et React Query. Les recherches et filtres sont envoyés au serveur avec pagination. Les champs absents restent visibles comme “Non trouvé” ou “À confirmer”. Les ratings, ouvertures en temps réel, stocks, promotions expirantes, files actives et réservations ne s’affichent que si les colonnes correspondantes existent et contiennent une valeur vérifiée. Le panier et les favoris sont des interactions locales non présentées comme des commandes finalisées.

## Backend et build

Le projet utilise le starter React/Express/tRPC/Drizzle avec MySQL géré. Le schéma est additif. Le seed est relancé uniquement par une commande explicite après migration. `pnpm check`, `pnpm test`, `pnpm build` et un contrôle HTTP de `/api/health` seront exécutés avant livraison. Le serveur écoutera sur `0.0.0.0` et le manifeste des routes sera servi sous `/manus-routes.json`.

## Limites connues

REA a été étudié via sa documentation GitHub publique, mais son installation complète et son workflow MCP ne sont pas nécessaires pour cette application web. L’inspection navigateur de Bizerte Connect, Carrefour Tunisie et du README REA est documentée par les observations réalisées; les logos, assets et codes propriétaires ne sont pas réutilisés. La carte est préparée comme composant d’aperçu et n’affichera pas de faux marqueurs GPS : les coordonnées manquantes restent signalées.
