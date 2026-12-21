# Hand-over: the Career141 live demo (DEMO-10)

What this is: a working demo of the Career141 platform. The real backend runs on a server; the screens (this repo) call it. Sample data is gone from the screens: what you see comes from the API. What is not built is listed in `docs/GAPS.md` (read it first; it is the honest list of what the demo cannot do yet).

## Addresses
| What | Address |
|---|---|
| The site (this repo, Cloudflare Workers) | https://demo.career141.com |
| The API, and its Swagger docs | https://api-demo.career141.com , https://api-demo.career141.com/docs |
| Sign-in (Keycloak: realms `career141` for people, `career141-staff` for staff; the admin console is blocked) | https://auth-demo.career141.com |
| Test mailbox (all demo emails land here; it asks for its own login) | https://mail-demo.career141.com |
| Staff sign-in | https://demo.career141.com/auth?intent=admin |
| Code | GitHub `career141-dev-team/jobplatform-sample` (this site), `career141-dev-team/career141-job-post-platform` (API) |
| Server | `213.136.65.161`, user `demo`, folder `/opt/demo`, compose project `c141demo`. **Shared with the TA System and Ops System: only touch `c141demo`.** Never prune, never change the firewall, never restart Caddy or other containers. |

The API only accepts calls from `https://demo.career141.com` (CORS), so a site running on your own computer cannot use the demo API. Run the backend locally for that (backend repo README).

## Where the secrets live (names only, never values)
- **Server `/opt/demo/.env`** (mode 600, written by `infra/docker/demo-env.sh`; the full list of names is `infra/docker/demo.env.example` in the API repo). Groups: database passwords, Keycloak client secrets, `VERIFICATION_CODE_SECRET` / `UNSUBSCRIBE_SECRET` / `FILES_*` / `CV_ENCRYPTION_KEYS`, R2 (`R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_FILES`, `R2_BUCKET_BACKUPS`), `TURNSTILE_SECRET_KEY`, WhatsApp (`WHATSAPP_*`), payments (`PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_CHECKOUT_URL`, `PAYHERE_NOTIFY_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), `ANTHROPIC_API_KEY`, `MAILPIT_PASSWORD`.
- **GitHub, API repo, Environment `demo`:** `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS` (the deploy key).
- **GitHub, this repo, Actions secrets:** `CLOUDFLARE_API_TOKEN` (Workers Scripts - Edit only), `CLOUDFLARE_ACCOUNT_ID`.
- **The site itself holds no secret.** Only `NEXT_PUBLIC_API_URL` (an address, not a secret) is set at build time.
- Nobody writes a value into a doc, a chat, a commit or a PR. Rotate a key that was ever pasted anywhere.

### Not set on the demo server today (so these features answer an error)
`PAYHERE_*` and `STRIPE_*` empty: a job cannot be paid, so no new job goes live from the post flow (the 20 seeded live jobs still work). `ANTHROPIC_API_KEY` empty: AI helpers answer "unavailable". WhatsApp not connected: phone codes go by email. `R2_BUCKET_BACKUPS` empty. To switch them on: put the values in `/opt/demo/.env` on the server, then restart the API container (below). The PayHere notify address must be public https (`https://api-demo.career141.com/...`).

## Deploy
- **The site:** every merge to `main` runs `.github/workflows/deploy.yml` (bun install, `bun run build:cf`, `wrangler deploy`). It is live about 5 minutes later. Watch it in GitHub: Actions > Deploy.
- **The API:** every merge to `main` of the API repo runs CI, then **Deploy demo** (image to ghcr.io, copy `infra/`, `infra/deploy/deploy.sh <sha>` on the server; migrations run first; the old version is put back if the new one does not start). By hand: Actions > Deploy demo > Run workflow, on `main`.
- Before merging a UI change: `node node_modules/typescript/bin/tsc --noEmit`, then `NEXT_PUBLIC_API_URL=https://api-demo.career141.com node node_modules/next/dist/bin/next build`. Both must pass. Nothing may import `data/seed.ts` (it is deleted).

## Roll back
- **The site:** revert the bad merge on `main` (GitHub: the merged PR > Revert > merge the revert PR); the deploy runs again. Quicker: Cloudflare dashboard > Workers & Pages > `career141-demo-ui` > Deployments > pick the last good one > Rollback.
- **The API:** on the server, as `demo`: `cat /opt/demo/.deployed-tag` shows the running version. Then `cd /opt/demo/repo && bash infra/deploy/deploy.sh <good commit sha>`. Details and logs: `docs/DEPLOY.md` in the API repo.
- **Data:** daily dumps of both databases are in `/opt/demo/backups` (7 days). Restore steps are in the API repo's `docs/DEPLOY.md`.

## Accounts and data
- Seeded company admins (password: ask the server owner; none is written here): Kandula Tea, Pearl Coast, Ruhuna Foods, Serendib Softworks have live jobs; Ceylon Logistics and NexGen Fintech have none (the screens show "No live jobs yet").
- Staff accounts are created by a super admin. Staff sign in at `/auth?intent=admin` and must have an authenticator app (the screen refuses a staff account without one).
- The test run is `docs/DEMO-TEST.md`.

## Known problems (full list: docs/GAPS.md)
- **Sign-in loop** after deleting an account: Keycloak keeps the browser's old session of the deleted account (the API correctly says "Account deleted"). Use a private window or clear the `auth-demo.career141.com` cookies. The proper fix is two tasks: the API disables the Keycloak user on delete, and the site ends the Keycloak session when it sees "Account deleted".
- No employer "shortlist" action in the API (Shortlisted, On hold, Hired): needs a backend task.
- Built on the API but not on the screens: employer overview numbers, billing and invoices, analytics, team and invitations, candidate search; admin: company verification, payments, matching quality, staff access, audit log, packages and content.
- `main` is not protected: ask for branch protection (a pull request and one review before merging).

## Who to ask
The task list is on team.career141.com (task IDs `DEMO-xx`, `BE-xx`). Server and Caddy: Sanjeev. Backend decisions: the backend lead.
