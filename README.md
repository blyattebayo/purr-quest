# PurrQuest

PurrQuest is a Polymorph plugin for calm daily cat training quests. The public beta scope keeps the core loop simple: pet profile, daily quests, session preview, attempt finish, XP, stickers, progress, and a lightweight journal note per attempt.

## Structure

- `plugin.json` declares backend routes, DB migrations, frontend bundle, mount path, and navigation.
- `be/` contains Laravel-style plugin backend code, migrations, seeded content, pets, attempts, progression, achievements, and journal endpoints.
- `fe/` contains the React standalone plugin bundle, MobX stores, mobile-first UI, and standalone dev bootstrap.

## Authentication

The plugin uses core authentication. PurrQuest shows its own login, registration,
forgot-password, and reset-password screens, but all credentials are posted to the
core `/api/v1/auth/*` endpoints; the core owns users, sessions, and cookies. Plugin
API routes remain protected by `auth:api`.

- **Sessions are sliding**: while the user is active the core renews the `cms_at`
  access cookie on each response (bounded by the absolute `aex` cap), so active
  players are not logged out. After a long idle gap the standalone client performs a
  single `/auth/refresh` retry on `401` (mirrors the core `authTask`).
- **Self-registration** (`POST /auth/register`) is gated by the core flag
  `AUTH_SELF_REGISTRATION_ENABLED` (off by default) and sends an email-verification
  link. New users are created active; verification is surfaced as a soft banner, not
  a hard block. Configure a real `MAIL_MAILER` to actually send mail (defaults to `log`).
- **Same-origin requirement**: this standalone model relies on httpOnly cookies with
  `SameSite=Strict` and CSRF-by-`Sec-Fetch-Site`. The SPA shell **must** be served
  from the same origin as `/api/v1` (it is — via the plugin `web` routes). Serving the
  SPA from a different origin/CDN breaks cookie auth unless you add that origin to
  `security.csrf.allowed_origins` and relax cookie `SameSite`.

## Content

Beta content is seed-only via `be/data/content.json`. Re-enable or sync the plugin after changing seed content. A content admin UI is intentionally out of beta scope.

## Development

```bash
cd plugins/purr_quest/fe
npm install
npm run dev
```

The standalone dev server uses `src/bootstrap.tsx` demo data. In the host, PurrQuest is loaded through the frontend plugin manifest and mounted at `/plugins/purr_quest`.

## Build And Tests

```bash
cd plugins/purr_quest/fe
npm test
npm run build
```

Backend tests are owned by the plugin package and its own CI. This package carries its own Pest setup and uses the Laravel host only as a runtime dependency:

```bash
composer install
POLYMORPH_HOST_ROOT=/path/to/installed/be composer test
```

In this development container `POLYMORPH_HOST_ROOT` defaults to the sibling `be/` directory, so `composer test` works from `plugins/purr_quest`.

Core platform contract tests remain in `be/tests` and use synthetic plugins only — see [docs/plugin-tests.md](../../docs/plugin-tests.md).

## Beta Limitations

- No persistent step checklist or timer state.
- No offline queue.
- No push notifications.
- No content CMS.
- No family sharing.
- Journal support is intentionally lightweight: one note per finished attempt.
