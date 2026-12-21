# Live demo test (DEMO-10)

Run on **https://demo.career141.com**, after the DEMO-06 to DEMO-10 pull requests are merged and the site has deployed (about 5 minutes after the merge).

Rules for the run:
- Use a **private / InPrivate window per account**, so one sign-in never leaks into the next one. (An old Keycloak sign-in of a deleted account loops back to "Candidate sign in required"; a private window avoids it.)
- Three accounts: **candidate** (a new sign-up), **employer** (a seeded company admin), **admin** (a staff account with the moderation and support roles). Passwords are never written here: ask the owner of the demo server.
- Mails (verification codes) arrive at https://mail-demo.career141.com.
- Tick a line with the date and your name: `- [x] 2026-12-21 AB`. If a line fails, do not tick it: write the red message and the time under it.
- Known on the demo today: no payment provider and no AI key are set on the server (see `docs/GAPS.md`), so **a job cannot be paid and go live from the post flow**. Lines marked (needs PayHere) stay open until the keys are added.

## 1. Candidate (new account)
- [ ] Sign up with a new email; the verification mail arrives; sign-in works.
- [ ] Profile: headline, location, a skill, one experience saved.
- [ ] Upload a PDF as CV; it appears; make it the main one. A non-PDF file is refused.
- [ ] Find jobs: open a live job of Kandula Tea; Save it; it shows under Saved jobs.
- [ ] Apply to that job with the CV; the application shows "Applied" under Applications.
- [ ] Sign out; sign in again; the application is still there.

## 2. Employer (seeded company admin, e.g. the Kandula Tea admin)
- [ ] Sign in; the sidebar shows Overview, Jobs, Applications, Messages, Company.
- [ ] Company: change the about text; save; reload; the change stays.
- [ ] Post a job: the 4 steps save a draft; the pay step shows the invoice. (needs PayHere) Pay with the PayHere test card; the job goes live at once and the invoice is mailed.
- [ ] Applications: pick the job; the candidate from section 1 is in the list.
- [ ] Press "View profile"; the candidate sees "CV viewed" afterwards (section 1 bell).
- [ ] Download the CV; show contact details.
- [ ] Mark the application Reviewed.
- [ ] Shortlist the candidate. **Not possible yet:** the API has no shortlist action (GAPS). Leave open until the backend task is done.
- [ ] Send a message to the candidate.

## 3. Admin (staff sign-in: https://demo.career141.com/auth?intent=admin)
- [ ] Staff sign-in asks for the two-step code; without a set-up authenticator the screen says so.
- [ ] Overview shows the counts of the admin's own roles only.
- [ ] Held jobs: a held job lists with its reason; open it; Approve it with a reason (or Ask for edits / Reject); it leaves the list. A decision without a reason is refused. (needs a held job: with no payment none can come from the post flow, so ask the backend owner to seed one first)
- [ ] Duplicate CVs: Scan; needs a seeded pair of accounts with the same CV (upload the same PDF in two candidate accounts, then Scan); decide the pair Same person / Different people with a reason.
- [ ] Support: send a message through the public contact form; it shows as an open ticket; reply to the person; the status changes.
- [ ] An employer or candidate account opening /admin sees "Not allowed".
- [ ] Roles: a moderation-only staff sees Held jobs and Duplicate CVs but not Support; a support-only staff sees only Support; opening the other URL says "Your role cannot open this screen".

## 4. Back to the candidate
- [ ] The employer's message arrives under Messages (unread count in the sidebar); reply to it.
- [ ] The employer sees the reply under Messages.
- [ ] The bell shows the "CV viewed" and "new message" notices; Mark all read works.

## 5. Delete account (last, on the new candidate account)
- [ ] Settings: delete the account; the screen signs out. Signing in again is refused.

## Result
Run by: ______ Date: ______ Lines ticked: __ of __. Open lines and why: ______

## 6. Google and LinkedIn (DEMO-11; needs the real keys on the server)
Use a private window each time. Do not use a staff or `career141.com` email: those are refused.
- [ ] New Google user: "Continue with Google" opens Google, comes back signed in, shows the consent screen once, lands on the candidate overview.
- [ ] New LinkedIn user: the same with LinkedIn.
- [ ] Profile: "Use my LinkedIn" fills the name and shows the photo; the name can be edited; "Save changes" keeps it after a reload.
- [ ] Existing email: sign in with Google using an email that already has a password account; the page asks for that account's password; afterwards it is the same account (no second one in Admin or the profile).
- [ ] Cancel on the Google page: back on the sign-in page with "Sign-in was cancelled."
- [ ] A `career141.com` Google email is refused ("This account cannot sign in here.").
- [ ] An account with no password (quick post only) tries Google with the same email: it fails with a clear message and no second account is made.
- [ ] Employer tab, "Continue with Google" with the email of a job seeker account: "This email belongs to a job seeker account."
