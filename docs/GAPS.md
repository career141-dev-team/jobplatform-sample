# Gaps between the demo UI and the API

One line per thing the UI has (or had) that the API does not do yet. Do not invent endpoints: tell the backend team.

- Candidate sign-up had a "City" field; `POST /auth/register/candidate` has no city, so the field is gone (DEMO-04).
- "Forgot password" had no endpoint in the API; it is on the Keycloak sign-in page, so the button is gone (DEMO-04).
- A new client has no company yet and the API has no company-setup call the UI can use; `/company/setup` goes to `/employer` (DEMO-04).
- Signed-in users are shown on the first sample candidate / company until the mock data is replaced in DEMO-10 (DEMO-04).
- The demo role switcher and the demo reset button are gone: sign-in is real, and the sample data cannot be reset from the UI (DEMO-04).
- The demo has no Terms or Privacy pages to link from the consent screen (DEMO-04).
- TODO DEMO-10: the area guards still read the sample store's role (kept in the browser). When real data arrives, every guard must read the signed-in user from /auth/me, and the API must enforce role and company ownership.
- Launch blocker: sign-up uses Cloudflare's always-pass test bot key on the demo. Production needs a real Turnstile key.
- After the email code the user signs in again on the Keycloak page (two steps). A known friction point for the director.
