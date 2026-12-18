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
