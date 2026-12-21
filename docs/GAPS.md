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
- Mock data files were removed in DEMO-10.
- Home page: "Verified employers" count removed (the API has no total for it).
- Prices on /pricing are the seeded placeholders until finance approves them (B-02). Collections filter is single-choice.
One line per thing the UI has (or had) that the API does not do yet. Do not invent endpoints: tell the backend team.

- Candidate sign-up had a "City" field; `POST /auth/register/candidate` has no city, so the field is gone (DEMO-04).
- "Forgot password" had no endpoint in the API; it is on the Keycloak sign-in page, so the button is gone (DEMO-04).
- A new client has no company yet and the API does have a company-setup call (`POST /companies`, wrongly missed here), now used by the company form in DEMO-08; `/company/setup` goes to `/employer` (DEMO-04).
- Done in DEMO-10: the sample candidate / company is gone; every area reads the signed-in user from /auth/me.
- The demo role switcher and the demo reset button are gone: sign-in is real, and the sample data cannot be reset from the UI (DEMO-04).
- The demo has no Terms or Privacy pages to link from the consent screen (DEMO-04).
- Done in DEMO-10: every area guard reads the signed-in user from /auth/me. The API still enforces role and company ownership.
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
- Overview: recommended jobs and the profile bar are real. Applications, saved jobs and messages became real in DEMO-07.
- Delete account: signs the user out at once and the API erases the data after 30 days. Signing in again being refused is not yet tested end to end.

## DEMO-08 (employer: post a job and pay)

- Payment: PayHere and Stripe keys are empty on the demo server, so `POST /companies/{id}/orders` answers 503 PAYMENTS_NOT_CONFIGURED. The pay step then shows the invoice (from `POST /pricing/quote`) and the job stays "Awaiting payment", so no job can go live on the demo until a payment provider is set up. Redirect to PayHere / Stripe is built from the API's `checkout` answer but untested.
- AI: `ANTHROPIC_API_KEY` is empty on the demo server, so "Suggest questions" answers AI_UNAVAILABLE. The button hides itself after that answer (the API has no "is AI on" call, so it shows until the first try).
- Quick post: built with an email code only (the API also takes a phone code by WhatsApp, which is not connected on the demo). Posting by chat, pasted text or a poster is not built.
- Wizard: no poster upload, campaigns, start date or "interview within" field, no quality tips (`GET .../tips`), and a saved draft shows its place by name only (choose again to change it). Salary is LKR per month only.
- My jobs: lists the real jobs and drafts and continues a draft. Pause, close, renew, duplicate, boost and share are not built (the old sample buttons are gone for a signed-in client).
- Credits: no "publish with a credit" path and no credits pill yet (`/credits`, `publish-with-credit`).
- Company: the setup form asks only name, industry and size. About and website are on the Company screen (DEMO-09); logo is not built.
- The other employer screens (overview numbers, billing, analytics) are not connected; see DEMO-09 and DEMO-10.
- Invoice step: it shows the lines, VAT and total, but not the company name and billing address a real invoice needs. It also does not show an order already paid or pending: "Pay or edit" stays on a job waiting for the payment webhook. The API refuses a second payment (ALREADY_PAID) and reuses the open order, so a double click is safe.
- Quick post: the screen does not name the live-job limit for unverified companies (the API sends it as LIVE_JOB_LIMIT when reached). Needs a director decision: do level-0 jobs go live after the automatic check only, or does a person review new companies first? The proposal and the spec disagree.
- Director decisions still open: whether salary is always shown to candidates (E-04 vs T-05); prices and VAT (B-02, B-04); PayHere plus bank transfer vs Stripe, and a manual-invoice path.
- Not built, needed before launch: close a job with the "vacancy closed" message to applicants (E-19), the credits pill, role by chat, pasted text and poster reading (E-02, E-03).

## DEMO-09 (employer: applicants, messages, company)

- Shortlist: the API has no employer "shortlist" action. An employer can mark an applicant Reviewed or Not suitable (Not suitable tells the candidate once, and can be taken back). The status SHORTLISTED exists but nothing sets it, so the screen has no Shortlist button. The spec wants Applied, shortlisted, on hold, not selected and hired at launch (see the proposal notes): needs a backend task.
- Applicants: one job at a time, filtered by New, Reviewed or Not suitable. Not built: search chips, sort by match, match evidence, AI summary, "wrong match" flag, salary filters, bulk actions, the three-pane layout. The API has all of these.
- CV and contact: "Download CV" and "Show contact details" are built. Each is logged, and charges against the company's allowance after the free first use. The screen does not show the remaining allowance.
- Opening an applicant marks it Reviewed and tells the candidate their CV was seen (the API does this). Nothing on the screen warns the employer first.
- Messages: text only. Attachments, live updates (WebSocket) and the unread badge in the side menu are not built; the conversation list refreshes when opened.
- Company page: name, about, website, industry and size can be edited. Logo, banner, locations and the verification request (`/verification-reviews`) are not built. Saving needs company admin or the manage-company permission.
- Hidden for a signed-in client (the API has them, not wired in this task): overview numbers (`/overview`), team and invitations (`/members`, `/invitations`), billing, invoices and credits, analytics, candidate search and campaigns. These screens show "Not connected on the demo yet" instead of the sample company's data.
- Done-when on the demo: the 20 live jobs belong to four demo companies (not Ceylon Logistics, which has none live), and no job can go live from DEMO-08 until PayHere keys are set. The candidate must apply to one of the existing live jobs, and the employer signs in as that company's admin.
- Open-to-view: a profile opens only after "View profile", because the API marks it Reviewed and tells the candidate their CV was seen. The API stays as it is (director-approved alert); the director may still want an explicit "mark reviewed" instead.
- Allowance: a note warns that a CV or contact use may draw on the plan's allowance. The remaining allowance is not shown.
- Not built: the reply-within promise and the count of applicants past it, age or notice period in the list (age shown to clients is still open: C-15 vs T-10), paging past 50 applicants, an unread badge on the Messages menu link, a plain "ask your admin" message on a refused company save, a check that messaging an applicant marked Not suitable behaves as the spec wants.
- Done-when, PR note: met except "shortlists them", which needs a backend task (a shortlist action, plus On hold and Hired). Team, billing, analytics and overview numbers are skipped although the API has them: separate tasks, billing and credits first.
- Not tested in a browser. Test order: a candidate applies to a live job of a demo company, that company's admin signs in, opens the applicant, marks Reviewed, sends a message, the candidate reads it. Also Ceylon Logistics (no live jobs): it should say "No live jobs yet".

## DEMO-07 (apply, applications, saved jobs, messages, notifications)

- Demo data: all 20 demo jobs use the "CV" apply method and none has screening questions. So Apply needs a CV, and CV upload fails on the demo until R2 and ClamAV are fixed (see above). Screening questions are built from the API's types but cannot be tried on the demo until a job has some.
- Save: the API has no "is this job saved" call, so the job page looks in the newest 50 saved jobs; an older save would show as not saved.
- Saved page: the "Saved searches" and "Following" tabs were removed. Saved searches live under Alerts (DEMO-06); `GET /me/followed-companies` exists but follow / unfollow is not built yet.
- Applications: search by job title only (the API has no status filter). A sent application cannot be edited. A draft continues from its job page.
- Messages: no file attachments in the reply box yet (the API accepts one), and no live socket, so the open thread refreshes every 30 seconds. Starting a conversation is the employer's side only (API rule).
- Notifications: the bell shows the newest 20 for a signed-in candidate and refreshes every minute; there is no "see all" page and push is not wired. Titles for events the UI does not know yet are generic. The employer and admin bells are removed until they have an API (DEMO-10).
- Overview: the "Activity insight" card (CV view counts) was removed. The overview endpoint's own `unreadMessages` is a stub (TODO BE-29), so the page uses `/me/messages/unread-count`.
- Status words: the On hold, Job closed, Not selected and Withdrawn lines in the application panel are fixed text in the UI (On hold uses the director's wording). The API sends no text for them.
- C-18 "you were picked up": the API only records "CV opened" in the application timeline, with no notification event, so there is no alert and no count. Needs a backend event and the director's wording.
- C-20 "not called": the API has `application.not_selected` but no "not called" event or template. Not built.
- C-23 similar jobs after applying: not on the "Application sent" screen yet.
- C-17: the "contact me" option and the coordinator name are not shown (the receipt has only a message and the reply days).
- Save: ask the backend team for `isSaved` on the job response. Until then the Save button may show "Save" for an older saved job; pressing it is safe because saving twice changes nothing.
- Director decision needed: a candidate who withdraws can never apply to that job again (API rule). The screen warns first.


## DEMO-10 (admin, mock data removed)

- Admin screens built on the API: overview counts (`GET /admin/queue`, only the signed-in staff role's own keys), held and reported jobs (approve, ask for edits, reject, always with a reason), duplicate CVs (scan, decide), support tickets (read, reply, staff note, status). Everything else in the admin menu is gone and its URL says "Not connected on the demo yet".
- Admin screens skipped although the API has them: company verification, payment issues and payments, publishing-error retry, job reports of a company, matching quality, staff accounts and roles, settings, taxonomy and tax rates, the audit log, deletion requests and "hide profile", the CV and AI summary of a ticket. The overview counts of these queues show, without a link.
- Staff sign-in: the screen checks `GET /auth/2fa` and refuses a staff account with no authenticator. The old `showArea` shortcut that trusted Keycloak is removed.
- Duplicate CVs: the API masks the e-mail of both accounts and does not merge them; "Same person" only records the decision.
- Mock data removed: `data/seed.ts`, the sample store (now only theme and currency), the old employer screens (overview, jobs, wizard, applications, candidate search, messages, analytics, company, billing, settings), `lib/matching.ts`, `lib/booleanSearch.ts`, `lib/profile.ts`, and the sample types. Every area (candidate, employer, admin) now reads who is signed in from `GET /auth/me`.
- Gone with them: the "Phase 1 / Phase 2" and role switcher demo dock, the unused sample match table code ("How you match" is not on the job page yet; the API has match results but they are not wired), employer candidate search, billing, analytics and settings screens, the bell for employer and admin (only the candidate bell is on the API).
- Employer menu: Overview, Jobs, Applications, Messages, Company. The overview is a welcome card, not numbers (needs `/overview`, `/credits`, `/invoices`).
- Job search "Save search": saves the keyword only, as a job alert. The other filters are not stored in a saved search yet.
- Quick search (Ctrl+K) lists screens and sends a typed word to the job search; it no longer suggests vacancies.
- Roles: the admin menu and screens follow the staff roles (jobs and duplicate CVs: moderation, tickets: support; super admin all). Not built: poster view for held jobs (`GET /admin/jobs/{id}/poster`) and publish-error retry.
- DEMO-10 is NOT done until the live test is ticked: `docs/DEMO-TEST.md` is written but not ticked: it needs the PRs merged and deployed first, and two lines cannot be ticked yet (pay a job: no PayHere keys; shortlist: no API action).

## DEMO-11 (Google and LinkedIn sign-in)

- Buttons: "Continue with Google" and "Continue with LinkedIn" on Sign in and Create account (candidate and employer tabs, not staff). They start `GET /auth/login?idp=google|linkedin` (the employer tab adds `as=client`) and come back signed in. A new person gets an account at the first sign-in; the consent step shows, as for any new user.
- **Server set up 21 Dec:** real Google and LinkedIn keys are in `/opt/demo/.env` and in the Keycloak realm `career141`; the LinkedIn redirect address is registered. The Google client still needs `https://auth-demo.career141.com/realms/career141/broker/google/endpoint` added (Google answers `redirect_uri_mismatch` until then). **Not tested with a real sign-in yet.** It needs the real keys on the demo server (they are `replace-me` in `/opt/demo/.env`; a server task, never in the repo) and the two redirect addresses in the Google and LinkedIn consoles. If the realm was imported with the placeholders, the two providers must also be updated in Keycloak, from the server (its admin is not public).
- What arrives from the provider (BE-05): name, email and photo only. Name and email land in the account (`users.full_name`, `users.email`, email verified). The photo is not stored anywhere (no database column): the API returns it as `photoUrl` from the sign-in token on each call, and it is never used for matching (T-10). LinkedIn gives no work history, so none is read.
- Email: shown, not editable, by design: it is the verified account email from the provider (changing it would break the account link).
- "Use my LinkedIn" (or "Use my Google") on the profile (mostly the photo preview: the name already lands in the account at sign-in, so the click often changes nothing in the name field): shown only when the sign-in gave a photo. One click puts the name into the form and shows the photo; nothing is saved until "Save changes". Email is not editable on the profile (it is the account email). The photo is only shown, not saved, because the API has no place for it. The API does not say which provider signed the user in, so the button decides by the photo's host (`licdn.com` or `googleusercontent.com`); a LinkedIn user with no photo sees no button.
- Existing email: Keycloak shows "Account already exists" and asks for that account's password before it links (no second account). An account with no password (made only by quick post or LinkedIn) cannot link a second provider; it must sign in the way it was made.
- Cancel on the provider page: the API sends the browser to `/sign-in?error=cancelled`, which redirects to `/auth` with "Sign-in was cancelled."
- Employer: the same buttons start a client account (`as=client`). A job seeker's existing email is refused with "This email belongs to a job seeker account." Not tested by this task.
- Backend request: return which provider signed the user in (`idp`) in `GET /auth/me`, so the button does not have to guess from the photo host. LinkedIn photo links expire; an expired one is hidden.
- Not decided: saving the provider photo (needs a database column and consent wording; the director recommends not storing it at launch).
- Staff cannot use Google or LinkedIn (the API refuses staff emails); the staff tab has no buttons.
- Delete account: signs the user out at once and the API erases the data after 30 days. The live test (21 Dec) showed the API refuses the deleted user, but see the launch blocker below.

## DEMO-06 live test findings (21 Dec 2026)

- Launch blocker (backend): `DELETE /me/account` hides the profile and the API refuses the user (`/auth/me` gives 401), but the Keycloak user stays enabled, so the old email and password still pass the sign-in page. The backend must disable or remove the Keycloak user too (PDPA). The UI now shows "This account was deleted or is no longer active" after such a sign-in.
- FIXED 21 Dec: demo R2 bucket `jobs-files-demo` and a key limited to it are now in `/opt/demo/.env`; ClamAV restarted and healthy. Retest CV upload, download and "Download my data".
- (was) Launch need (also demo-blocking): no R2 storage is set in `/opt/demo/.env`, so CV upload, CV download and "Download my data" answer 503 / "File storage is not set up yet". They cannot be tested on the demo until a demo bucket and key are added.
- Launch need (also demo-blocking): the ClamAV container was unhealthy (clamd not running), so uploads fail the virus scan until it is restarted. A CV upload without a virus scan must never go live.
- Demo-only limit: WhatsApp is not connected, so phone codes always arrive by the email backup (Mailpit) and the phone can never reach "Verified" on the demo.
- Phone: the bot check now shows after the API asks for it (after 2 codes in an hour). On the demo it uses Cloudflare's always-pass test key.
- To test once R2 exists: the 30-day erase after Delete my account also removes the CV files from R2; CV download and Download my data work.
- No support page or email exists to link from "contact support" yet.
- Release checklist: production needs a real Turnstile site key (the demo uses Cloudflare's always-pass test key).
