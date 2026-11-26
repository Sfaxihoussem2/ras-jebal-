# TODO — RAS JEBEL DIGITAL

## Livré dans ce checkpoint

- [x] La homepage affiche le nom RAS JEBEL DIGITAL, les taglines arabe/français/anglais, un header professionnel, une recherche globale avec suggestions tRPC, le sélecteur de langue, la localisation, les favoris et le panier au niveau UI.
- [x] La navigation secondaire expose les catégories locales et devient une navigation adaptée au mobile; l’arabe est RTL par défaut et le français/l’anglais sont LTR.
- [x] Le hero propose une recherche, des catégories populaires, la découverte à proximité et un aperçu cartographique sans positions GPS inventées.
- [x] Les sections catégories, commerces, produits, services, carte, assistant et footer ont des états de données explicites; une base indisponible affiche un avertissement au lieu d’un catalogue vide présenté comme réel.
- [x] `/commerces` affiche des cartes avec nom, catégorie, description, adresse, téléphone lorsqu’il est publié, badge de vérification, pagination serveur et vues grille/liste.
- [x] `/commerces` prend en charge recherche et catégorie côté serveur; les capacités ouvertes, vérifiées, livraison et réservation sont signalées comme non activées faute de colonnes/règles confirmées.
- [x] `/commerces/:slug` affiche aperçu, produits, services, catalogues, contacts, source et emplacement avec état explicite lorsque les informations sont absentes.
- [x] `/marketplace` affiche recherche, catégorie, cartes produit, prix, disponibilité et dates uniquement lorsqu’ils existent dans le snapshot public.
- [x] `/produits/:slug` affiche image ou état d’image absent, nom, marque, format, description, prix, marchand, disponibilité, source, date de vérification et comparaison seulement lorsqu’il existe plusieurs lignes réelles.
- [x] Les services affichent prestation, tarif, durée, réservation/file et source lorsqu’ils sont présents; aucune file active n’est inventée.
- [x] Les tokens de design, composants réutilisables, responsive desktop/mobile, RTL/LTR et animations sobres avec Framer Motion sont en place.
- [x] Les tables Drizzle/MySQL, la migration, le seed idempotent et les procédures tRPC sont branchés; le snapshot public contient 175 commerces, 23 produits, 62 services et 54 catalogues.
- [x] Le manifeste `/manus-routes.json`, le plan, le rapport de réalisation et les captures sont présents; `pnpm check`, `pnpm test`, `pnpm build`, `/api/health` et les requêtes tRPC catalogue passent.

## À compléter lorsque les flux métier seront confirmés

- [ ] Ajouter les filtres avancés réellement alimentés par des colonnes métier : ouvert maintenant, distance/quartier, vérifié, livraison et réservation, avec drawer mobile actif.
- [ ] Persister favoris, panier et compte utilisateur; ajouter un vrai flux de commande/checkout si le modèle commercial est confirmé.
- [ ] Ajouter reviews, notes, files temps réel, réservations, stock et disponibilité seulement après activation de leurs tables et règles de vérification.
- [ ] Développer les interfaces métier spécialisées pour barbiers, restaurants, gyms, salles des fêtes et réparateurs.
- [ ] Compléter la traduction exhaustive de tous les libellés secondaires des écrans et ajouter des tests dédiés des requêtes catalogue et des états DB.
- [ ] Remplacer le placeholder hero par le média Managed Storage final dès que la génération asynchrone est terminée et validée.

## Livraison

- [x] La publication automatique n’a pas été activée; le projet reste prêt pour checkpoint et Preview.
- [ ] Publier uniquement après validation métier explicite des données et des fonctionnalités de commande/réservation.
