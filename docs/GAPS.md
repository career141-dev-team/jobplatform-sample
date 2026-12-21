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
- A new client has no company yet and the API does have a company-setup call (`POST /companies`, wrongly missed here), now used by the company form in DEMO-08; `/company/setup` goes to `/employer` (DEMO-04).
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
- Delete account: signs the user out at once and the API erases the data after 30 days. Signing in again being refused is not yet tested end to end.

## DEMO-08 (employer: post a job and pay)

- Payment: PayHere and Stripe keys are empty on the demo server, so `POST /companies/{id}/orders` answers 503 PAYMENTS_NOT_CONFIGURED. The pay step then shows the invoice (from `POST /pricing/quote`) and the job stays "Awaiting payment", so no job can go live on the demo until a payment provider is set up. Redirect to PayHere / Stripe is built from the API's `checkout` answer but untested.
- AI: `ANTHROPIC_API_KEY` is empty on the demo server, so "Suggest questions" answers AI_UNAVAILABLE. The button hides itself after that answer (the API has no "is AI on" call, so it shows until the first try).
- Quick post: built with an email code only (the API also takes a phone code by WhatsApp, which is not connected on the demo). Posting by chat, pasted text or a poster is not built.
- Wizard: no poster upload, campaigns, start date or "interview within" field, no quality tips (`GET .../tips`), and a saved draft shows its place by name only (choose again to change it). Salary is LKR per month only.
- My jobs: lists the real jobs and drafts and continues a draft. Pause, close, renew, duplicate, boost and share are not built (the old sample buttons are gone for a signed-in client).
- Credits: no "publish with a credit" path and no credits pill yet (`/credits`, `publish-with-credit`).
- Company: the setup form asks only name, industry and size. Logo, about and website are on the sample company screen until DEMO-10.
- The other employer screens (overview, applications, messages, billing, analytics) still show sample data.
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

