# Base immobilière Ras Jebel Digital

Cette livraison contient les annonces immobilières publiques vérifiées pour Ras Jebel et quelques environs proches, dans la période du 01/08/2026 au 08/12/2026. Les données sont préparées pour import dans Codex puis dans l’application.

## Contenu

- `properties.json` : 10 biens normalisés.
- `agencies.json` : agences identifiées publiquement.
- `property_sources.json` : URL et plateforme de chaque publication.
- `property_images.json` : 53 liens d’images associés aux biens, avec indication des fichiers téléchargés.
- `images_manifest.json` : provenance, statut de téléchargement et liens photo Facebook.
- `property_contacts.json` : noms publics et numéros affichés par les sources.
- `properties.csv` : version compatible Excel.
- `immobilier.sql` : structure PostgreSQL compatible, à adapter à la base existante.
- `collection_report.json` : sources consultées, exclusions et champs manquants.

## Règles de validation

Toutes les annonces ont le statut `pending_verification`. L’administrateur doit confirmer le prix, la disponibilité, les coordonnées, l’identité du contact et les droits d’utilisation des images avant publication. Les champs absents sont conservés à `null` ou vides. Les images Facebook dont le fichier original n’est pas exposé restent conservées comme liens publics vers la photo.

Les publications Facebook privées ou nécessitant une connexion n’ont pas été consultées. L’agence Letaief est conservée comme fiche d’agence, mais aucune annonce de la période n’a été ajoutée depuis son groupe inaccessible publiquement.

## Import dans Codex

Décompresser l’archive dans le dossier du projet, puis demander à Codex :

```text
Analyse le dossier data/immobilier sans modifier la base existante. Identifie le framework, l’ORM et le moteur SQL du projet. Vérifie les schémas JSON et propose un plan d’import avec migration additive. Ne remplace aucune table existante et ne publie aucune annonce avant validation administrateur.
```

## Sources principales

Les URLs originales et les dates sont dans `property_sources.json` et `collection_report.json`.
