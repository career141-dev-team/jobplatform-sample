// The employer's own company, jobs and payment on the real backend (DEMO-08). Every call needs the sign-in from DEMO-04.
import { api } from "@/lib/api";
import type { Paged } from "@/lib/candidate";

export interface Money {
  amount: number; // minor units (cents)
  currency: string;
}
export const money = (m: Money | null | undefined) =>
  m ? `${m.currency} ${(m.amount / 100).toLocaleString("en-LK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}` : "On request";

// ---------- company ----------
export const createCompany = (body: { name: string; countryCode: string; industryId?: string; size?: string }) =>
  api<{ id: string; name: string }>("/companies", { method: "POST", body });

// ---------- jobs ----------
export interface JobRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  campaignId: string | null;
  closingDate: string | null;
  updatedAt: string;
  complete: boolean;
}
/** The draft as the API returns it. Only the fields the wizard reads are typed. */
export interface JobView {
  id: string;
  title: string;
  status: string;
  employmentType?: string;
  workplaceType?: string;
  jobFunctionId?: string | null;
  industryId?: string | null;
  islandWide?: boolean;
  description?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  applyMethod?: string;
  closingDate?: string | null;
  replyWithinDays?: number | null;
  locations?: { id?: string; name?: string; location?: { id: string; name: string } }[];
  requirements?: { text: string; isRequired: boolean; kind?: string }[];
  questions?: { type: string; prompt: string; options?: unknown; isDealBreaker?: boolean; expectedAnswer?: string | null }[];
  missing?: ({ step: number; field: string } | string)[];
}
export interface QuestionInput {
  type: "YES_NO" | "MULTIPLE_CHOICE" | "NUMBER_MIN" | "SINGLE_CHOICE" | "SHORT_TEXT";
  prompt: string;
  options?: string[];
  isDealBreaker?: boolean;
  expectedAnswer?: string;
}

const base = (companyId: string) => `/companies/${companyId}`;
export const listCompanyJobs = (companyId: string, status = "") =>
  api<Paged<JobRow>>(`${base(companyId)}/jobs?limit=50${status ? `&status=${status}` : ""}`);
export const createJobDraft = (companyId: string, body: Record<string, unknown>) =>
  api<JobView>(`${base(companyId)}/jobs`, { method: "POST", body });
export const patchJob = (companyId: string, jobId: string, body: Record<string, unknown>) =>
  api<JobView>(`${base(companyId)}/jobs/${jobId}`, { method: "PATCH", body });
export const getJobDraft = (companyId: string, jobId: string) => api<JobView>(`${base(companyId)}/jobs/${jobId}`);
export const suggestQuestions = (companyId: string, jobId: string) =>
  api<{ suggestions: QuestionInput[] }>(`${base(companyId)}/jobs/${jobId}/suggest-questions`, { method: "POST" });
export const submitJob = (companyId: string, jobId: string) => api<JobView>(`${base(companyId)}/jobs/${jobId}/submit`, { method: "POST" });
export const cancelCheckout = (companyId: string, jobId: string) =>
  api<JobView>(`${base(companyId)}/jobs/${jobId}/cancel-checkout`, { method: "POST" });

// ---------- price and pay ----------
export interface Package {
  code: string;
  name: string;
  description: string | null;
  price: Money | null;
  validityDays: number | null;
  jobDays: number | null;
}
export interface Quote {
  lines: { code: string; name: string; amount: number; currency: string }[]; // amount and currency sit on the line itself
  subtotal: Money;
  taxes: { code: string; name: string; amount: number; currency: string }[];
  total: Money;
}
export const getPackages = () => api<{ packages: Package[] }>("/pricing");
export const getQuote = (packageCode: string) => api<Quote>("/pricing/quote", { method: "POST", body: { packageCode } });
export interface Checkout {
  url: string;
  method: "POST" | "GET";
  fields?: Record<string, string>;
}
export const createOrder = (companyId: string, body: { packageCode: string; jobId: string; billingEmail: string; acceptShorterRun?: boolean }) =>
  api<{ order: { id: string; total: Money | number }; checkout: Checkout }>(`${base(companyId)}/orders`, { method: "POST", body });

/** Sends the browser to the payment page: PayHere wants a posted form, Stripe a plain link. */
export function goToCheckout(c: Checkout) {
  if (c.method === "GET") {
    window.location.href = c.url;
    return;
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = c.url;
  for (const [k, v] of Object.entries(c.fields ?? {})) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

// ---------- quick post (no account) ----------
export const quickPostCode = (email: string, captchaToken: string) =>
  api<{ sent: boolean }>("/quick-post/code", { method: "POST", body: { email, captchaToken } });
export const quickPostVerify = (body: { email: string; code: string; companyName: string; hiringCountry: string; acceptTerms: boolean; acceptPrivacy: boolean }) =>
  api<{ accessToken: string; companyId: string }>("/quick-post/verify", { method: "POST", body });
