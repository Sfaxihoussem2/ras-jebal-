# RAS JEBEL DIGITAL

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

Start with the Webdev skill's default-template guide. Platform login, storage, payments and service contracts live in its shared references; read the relevant capability before extending its helper.

`server/_core/publicConfig.ts` exposes only named public runtime values. Private keys stay server-side. The platform serves managed `/manus-storage/` assets; the application does not register a second proxy.

Platform configuration is readable and editable through `webdev.config`. Default settings are initial values, not enforced constraints. The agent may modify the files, commands and configuration or follow the flexible guide for another stack.


## Email and password authentication

The application uses its own MySQL-backed email/password authentication. Google and Manus sign-in are not used by the login UI or authentication routes.

1. Configure `DATABASE_URL` for the existing MySQL database.
2. Generate a random secret with at least 32 characters and set it as `AUTH_SECRET`.
3. Apply the checked-in database migrations with `pnpm db:migrate`.
4. Start the application with `pnpm dev`.

New passwords are stored as scrypt hashes in the separate `email_credentials` table. Existing `users` rows are not deleted or overwritten. Existing accounts that have no password credential require a verified migration process before they can use password sign-in; registration intentionally prevents claiming an existing email address.
## Notifications et alertes

Les notifications fonctionnent par canaux ; chacun s'active uniquement si sa configuration est complète
(l'administration voit l'état dans `/admin`, le site n'annonce jamais un canal inactif).

| Canal | Toujours actif | Variables d'environnement |
| --- | --- | --- |
| Boîte de réception (`/compte/notifications`) | oui | — |
| Web Push (navigateur/mobile installé) | non | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` |
| E-mail (via Resend) | non | `RESEND_API_KEY`, `MAIL_FROM`, `PUBLIC_BASE_URL` |
| SMS (via Twilio) | non | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`, `PUBLIC_BASE_URL` |

`PUBLIC_BASE_URL` (ex. `https://ras-jebel.example`) sert aux liens de confirmation et de désabonnement.

Déclencheurs : louage signalé à la station (ligne suivie), nouvelle offre d'emploi publiée, nouvelle offre
commerciale approuvée (balayage toutes les 10 min), demande reçue par une fiche ou un commerce, course taxi
proche, validation/refus de fiche, chauffeur ou inscription commerçant.
Les abonnements par e-mail/SMS exigent une confirmation (double opt-in) et un lien de désabonnement.

Migration des notifications : `0013_notifications` (après `0012_email_password_auth`).

## Rôles : super administrateur et modérateur

| Rôle | Accès |
| --- | --- |
| `admin` (super administrateur) | tout, y compris `/admin/utilisateurs` (rôles), `/admin/commercants`, mise en avant premium, tarif taxi |
| `moderator` | valide/refuse fiches, annonces, actualités, projets, réservations ; traite signalements, demandes, chauffeurs et données pratiques |
| `pro` | espace pro : fiche, rendez-vous, demandes reçues |
| `user` | compte standard |

L'inscription crée toujours un compte `user`. **Créer le premier super administrateur** (aucune exposition web) :

```bash
# 1. créez le compte via le site (/inscription), puis :
pnpm set-role vous@example.com admin
```

Ensuite, depuis `/admin/utilisateurs`, le super administrateur nomme les modérateurs et les pros.
Garde-fous : on ne modifie pas son propre rôle et le dernier super administrateur ne peut pas être retiré.

## Prise de rendez-vous (barbiers, salons, médecins)

Le professionnel (`/pro/rendez-vous` → Configuration) définit ses services (durée, prix), ses horaires par jour
(plusieurs plages possibles), ses jours de congé, le pas des créneaux, le préavis, l'horizon de réservation,
le nombre de fauteuils en parallèle et la confirmation automatique. Sans configuration, la fiche garde le
formulaire de demande classique.
Le client choisit service → jour → créneau sur la fiche (`/beaute/...`, `/sante/...`), reçoit une référence, peut
ajouter le rendez-vous à son agenda (.ics) et le suivre ou l'annuler (`/rendez-vous/suivi`, `/compte/rendez-vous`).
Les créneaux sont calculés en heure de Tunis ; une transaction verrouille la fiche pour interdire tout double-booking.

## Tests

```bash
pnpm check && pnpm test                      # types + tests unitaires
# Tests d'intégration sur une vraie base MySQL/MariaDB (migrations appliquées) :
TEST_DATABASE_URL=mysql://user:pass@127.0.0.1:3306/rj pnpm vitest run server/integration.db.test.ts
```

## Mini-site commerce, avis, fiches modifiables

- **Mini-site de chaque commerce** (`/commerces/:slug/site`) : carte/catalogue, photos, horaires, accès, appel, WhatsApp et réservation de table (avec envoi WhatsApp). Le professionnel gère la carte et les photos dans `/pro/menu`. Seul le café Acacia garde sa page dédiée.
- **Avis clients** sur les fiches annuaire : un avis par compte, publié après modération (onglet *Avis* de `/admin`), impossible de noter sa propre fiche.
- **Mes annonces** (`/compte`) : modifier (une fiche publiée repasse en validation) ou supprimer (l'historique de rendez-vous/demandes est conservé : la fiche est alors seulement retirée du site).
- **Premium** : le pro le demande dans `/pro/premium` ; le super administrateur l'active en un clic depuis l'onglet *Demandes* (30 jours, expiration automatique). Aucun paiement en ligne n'est branché.

Migrations : `0010` … `0015` (dans l'ordre) via `pnpm db:migrate`.
