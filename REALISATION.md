# Rapport de réalisation — RAS JEBEL DIGITAL

## Résumé

RAS JEBEL DIGITAL est une première version web navigable de l’annuaire local et de la marketplace de Ras Jebel, Bizerte. L’interface adopte une direction « Méditerranée éditoriale, commerce de proximité premium » : bleu encre, teal local, orange promotionnel, fonds sable et typographies Plus Jakarta Sans / Noto Sans Arabic.

Le projet est disponible dans le dossier `/home/ubuntu/rasjebel`. Le Preview WebDev est la voie recommandée pour l’ouvrir; aucune publication publique n’a été déclenchée automatiquement.

## Fonctionnalités livrées

- Homepage avec hero, recherche globale avec suggestions serveur, statistiques, catégories, commerces, produits, services, aperçu cartographique sans faux marqueurs et bloc assistant IA prêt à être connecté.
- Annuaire `/commerces` avec recherche, catégorie, pagination serveur, vue grille/liste et état responsive desktop/mobile.
- Fiche `/commerces/:slug` avec coordonnées publiées, horaires, vérification, contacts, produits, services, catalogues et source lorsque disponible.
- Marketplace `/marketplace` avec recherche, filtre catégorie, cartes produit, prix et disponibilité uniquement lorsqu’ils existent dans le snapshot.
- Fiche `/produits/:slug` avec informations produit, source, date de vérification et comparaison uniquement lorsqu’il existe plusieurs lignes réelles pour le même produit.
- Arabe RTL par défaut, français et anglais LTR, avec sélecteur de langue persistant localement.
- Schéma Drizzle/MySQL, migrations et import idempotent du snapshot public : 175 commerces, 23 produits, 62 services et 54 catalogues.
- Manifeste `/manus-routes.json`, SEO de base, design system responsive, `prefers-reduced-motion` pris en compte par Framer Motion.

## Architecture

- Frontend React/Vite dans `client/src`.
- Serveur Express/tRPC dans `server`.
- Tables et migrations dans `drizzle`.
- Données de seed dans `server/seed-data.json`, importées par `pnpm db:seed`.
- Les requêtes catalogue interrogent la base au travers de `server/db.ts`; lorsque la base est absente ou indisponible, les endpoints renvoient un indicateur `available: false` et le front affiche un avertissement explicite plutôt qu’un faux catalogue vide.

## Validation exécutée

- `pnpm check` : réussi.
- `pnpm test` : réussi, 2 fichiers et 6 tests.
- `pnpm build` : réussi, build Vite et bundle serveur produits.
- `GET /api/health` : `{"status":"ok"}`.
- `GET /manus-routes.json` : JSON valide couvrant `/`, `/commerces`, `/commerces/:slug`, `/marketplace`, `/produits/:slug` et `/404`.
- Contrôle visuel réalisé sur desktop 1440 px et mobile 390 px pour homepage, annuaire, marketplace, fiche commerce et fiche produit.

## Captures

### Homepage desktop

![Homepage desktop](docs/screenshots/home-desktop.png)

### Homepage mobile RTL

![Homepage mobile](docs/screenshots/home-mobile.png)

### Annuaire desktop

![Annuaire desktop](docs/screenshots/commerces-desktop.png)

### Marketplace desktop

![Marketplace desktop](docs/screenshots/marketplace-desktop.png)

### Fiche commerce

![Fiche commerce](docs/screenshots/business-detail-desktop.png)

### Fiche produit

![Fiche produit](docs/screenshots/product-detail-desktop.png)

## Limites connues et suite recommandée

- Les files d’attente, réservations, notes, distances, ouverture en temps réel, stocks et livraisons ne sont pas activés faute de données confirmées; l’interface les signale ou les laisse en attente plutôt que de les inventer.
- Les favoris, le panier, le partage et les actions spécialisées sont présents au niveau UI mais ne constituent pas encore un compte ou un checkout persistant.
- Les filtres avancés « ouvert maintenant », vérifié, livraison et réservation sont visibles comme capacités à activer après ajout des champs et règles métier correspondants; le serveur ne prétend pas les appliquer aujourd’hui.
- Les interfaces métier spécialisées pour barbiers, restaurants, gyms et salles des fêtes devront être développées comme modules de réservation une fois les flux métier confirmés.
- La génération du visuel hero est stockée dans Managed Storage et peut continuer son remplacement asynchrone selon l’état du service d’images; un placeholder de rendu reste acceptable dans le Preview tant que le média n’est pas finalisé.
