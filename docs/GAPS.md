# Gaps between the demo UI and the API

One line per thing the UI shows that the API cannot do yet. The button is hidden or off until the endpoint exists.

## DEMO-05 (public pages)

- Career advice, legal and help pages: no content endpoints, so the pages are not built.
- Job search: no filter for experience, company name or "highest salary" sort, so those were removed. Island-wide jobs always appear (the API only has "island-wide only").
- Job page: the API gives no responsibilities, benefits, skills list, headcount, screening questions, views or applicant count. Those sections are hidden.
- Job page: Apply is off for signed-in users until applications are connected (a later task). Guests get the sign-in prompt.
- Job page: save, follow, report and "How you match" are hidden until their endpoints are connected.
- Company page: `GET /jobs` has no company filter, so open roles search the company name and keep this company's jobs (max 50).
- Company page: no team size, registration number or join date in the public API.
- Home page: "Applications submitted" and "Districts covered" removed (no public counts). "Recommended for you" removed (needs matching).
- Pricing: `GET /pricing` shows packages and build-your-own options; the live price calculator and checkout come with the billing task.
- Mock data files stay until DEMO-10.
- Home page: "Verified employers" count removed (the API has no total for it).
- Prices on /pricing are the seeded placeholders until finance approves them (B-02). Collections filter is single-choice.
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

## DEMO-06 (candidate profile and settings)

- CV scan states: the API scans during the upload and answers at once (clean, or `FILE_INFECTED` / type / size errors), so there is no "waiting" state to show. The error text comes from the API.
- Phone: `GET /auth/me` returns the number but not whether it is verified, so the "Verified" badge shows only after verifying in this visit. Ask the backend team to add `phoneVerified` to `/auth/me`.
- Phone: after 2 codes in an hour the API wants a CAPTCHA token (`CAPTCHA_REQUIRED`). The profile page has no CAPTCHA widget yet, so the user sees the API error and waits.
- Job alerts: the API has create, list and delete (saved searches) only. Edit and pause are hidden. Alert emails follow the notification settings below.
- Job alerts: the old "alert keywords / frequency / email / in-app" form is replaced by saved searches plus the notification settings. Frequency is INSTANT or DAILY (next 8 am), not weekly.
- Notification settings: WhatsApp and SMS stay off until the user turns them on, as the API says.
- Profile: no field for languages, city typed as text or work arrangement as a single choice; the profile has a location picker (province, district, city) and job preferences instead. CV extraction review is not in the UI.
- Profile: there is no "six-month review" reminder or "profile views" count in the API, so the reminder banner and the views metric are removed.
- Overview: recommended jobs and the profile bar are real. Applications, saved jobs and messages stay sample data until their tasks.
- Delete account: signs the user out at once and the API erases the data after 30 days. The live test (21 Dec) showed the API refuses the deleted user, but see the launch blocker below.

## DEMO-06 live test findings (21 Dec 2026)

- Launch blocker (backend): `DELETE /me/account` hides the profile and the API refuses the user (`/auth/me` gives 401), but the Keycloak user stays enabled, so the old email and password still pass the sign-in page. The backend must disable or remove the Keycloak user too (PDPA). The UI now shows "This account was deleted or is no longer active" after such a sign-in.
- Launch need (also demo-blocking): no R2 storage is set in `/opt/demo/.env`, so CV upload, CV download and "Download my data" answer 503 / "File storage is not set up yet". They cannot be tested on the demo until a demo bucket and key are added.
- Launch need (also demo-blocking): the ClamAV container was unhealthy (clamd not running), so uploads fail the virus scan until it is restarted. A CV upload without a virus scan must never go live.
- Demo-only limit: WhatsApp is not connected, so phone codes always arrive by the email backup (Mailpit) and the phone can never reach "Verified" on the demo.
- Phone: the bot check now shows after the API asks for it (after 2 codes in an hour). On the demo it uses Cloudflare's always-pass test key.
- To test once R2 exists: the 30-day erase after Delete my account also removes the CV files from R2; CV download and Download my data work.
- No support page or email exists to link from "contact support" yet.
- Release checklist: production needs a real Turnstile site key (the demo uses Cloudflare's always-pass test key).
