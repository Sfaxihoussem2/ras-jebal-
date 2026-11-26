# État de la recherche photo — RAS JEBEL DIGITAL

## Situation

La recherche complète a été lancée pour les 175 commerces existants, avec une tâche indépendante par commerce et des règles strictes de vérification. Le workflow a démarré 175 tâches, dont 26 ont terminé avant l’arrêt automatique avec l’erreur `creditNotEnough`. Les 149 tâches restantes n’ont donc pas produit de résultat vérifié.

Aucune photo ne doit être ajoutée au catalogue comme authentique sur la seule base du nom, d’un résultat de recherche ou d’une URL de réseau social. Les résultats qui n’ont pas été récupérés ne sont pas convertis en « sans photo » : ils restent à rechercher.

## Inventaire existant

L’inventaire local contient 175 fiches avec identifiants stables `RJ-0001` à `RJ-0175`. Le champ source est renseigné pour les 175 fiches, mais le champ `Photos` ne contient actuellement aucune photo intégrée. Les sources existantes comprennent 77 liens Facebook, 36 liens Instagram, 16 sites web et des fiches de répertoires locaux ou institutionnels.

Ces URLs sont des pistes de recherche et non une autorisation automatique de téléchargement ou de republication. Une photo ne pourra devenir une image publiée que si l’entreprise, le lieu et la possibilité de réutilisation sont suffisamment établis.

## Règles de reprise

Pour chaque commerce, la reprise doit produire l’un des statuts suivants : `verified_reusable`, `verified_source_only`, `no_verified_photo` ou `ambiguous`. Une image vérifiée doit rester liée à l’identifiant du commerce, conserver son URL source, préciser son type, son texte alternatif et sa base de réutilisation. Une image seulement visible sur une plateforme mais dont la licence n’est pas établie doit rester une référence source, sans téléchargement ni republication.

La prochaine étape technique est d’intégrer un modèle `business_images` et un manifeste d’import idempotent seulement après récupération des résultats de recherche. Cela évite d’écraser une meilleure image vérifiée ou de créer des doublons.

## Fichiers de référence

- Inventaire : `server/seed-data.json`
- Application : `/home/ubuntu/rasjebel`
- Cahier des charges : `/home/ubuntu/upload/pasted_content_3.txt`
- Rapport initial : `REALISATION.md`
