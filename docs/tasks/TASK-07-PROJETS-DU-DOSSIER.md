# TASK 07 — Projets du dossier

## Implémentation

Le module est intégré à l’application existante, avec les routes `/projets`, `/projets/:slug`, `/projets/ajouter`, `/compte/projets` et `/admin/projets`.

### Données

La migration `0009_projects.sql` ajoute `projects`, `projectFavorites` et `projectReports`. Les projets possèdent un propriétaire, un slug unique, les informations éditoriales, les images, les contacts publics optionnels, le statut métier et le statut de modération. Les projets sont créés en `pending` et ne sont visibles publiquement qu’après approbation.

### API et permissions

Les procédures tRPC `projects.list`, `detail`, `create`, `update`, `delete`, `mine`, `uploadImage`, `favorite`, `report`, `adminList` et `moderate` sont implémentées. La création, la modification, la suppression, l’ajout aux favoris et l’upload demandent une session. Les procédures d’administration utilisent l’authentification modérateur existante. Les requêtes personnelles sont limitées à l’utilisateur connecté et les actions de modération sont vérifiées côté serveur.

### UX

La liste permet recherche, catégorie, lieu, statut et pagination. La fiche affiche galerie, objectifs, besoins, propriétaire, contact public, partage, favoris et signalement. Le formulaire valide les champs, les contacts et les images JPEG/PNG/WebP jusqu’à 5 Mo. L’espace « Mes projets » permet de suivre, modifier et supprimer ses soumissions. Le dashboard permet approuver, rejeter avec motif et retirer un projet avec confirmation.

### Notifications et limites

Les confirmations UI utilisent les notifications locales existantes. Aucun SMS, email ou WhatsApp n’est déclaré comme envoyé. La disponibilité, le financement et le paiement ne sont pas simulés. Les images sont envoyées via le helper de stockage existant.

## Vérification

- Miro a été consulté, mais le tableau est privé et demandait une authentification ; la spécification écrite a donc été utilisée.
- Vérifications statiques effectuées : routes, imports, migration et `git diff --check`.
- Les scripts npm demandés (`npm run check`, `npm test`, `npm run build`, puis `npm run dev`) doivent être exécutés dans un environnement disposant de Node/npm ; l’environnement agent ne fournit pas ces binaires sur PATH, donc aucun résultat de test runtime ne peut être déclaré ici.

## Restant

La vérification navigateur complète et les tests d’intégration avec une base de données réelle restent à exécuter dans l’environnement de développement de l’équipe.
