// The employer's own company, jobs and payment on the real backend (DEMO-08). Every call needs the sign-in from DEMO-04.
import { api } from "@/lib/api";
import type { Paged } from "@/lib/candidate";

export interface Money {
  amount: number; // minor units (cents)
  currency: string;
}
export const money = (m: Money | null | undefined) =>
  m ? `${m.currency} ${(m.amount / 100).toLocaleString("en-LK", { minimumFractionDigits: m.amount % 100 ? 2 : 0, maximumFractionDigits: 2 })}` : "On request";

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

// ---------- applicants (DEMO-09) ----------
export interface Applicant {
  id: string;
  state: "UNREAD" | "REVIEWED" | "NOT_SUITABLE";
  status: string;
  submittedAt: string | null;
  hasCv: boolean;
  fullName: string | null;
  headline: string | null;
  location: string | null;
  availability: string | null;
  expectedSalary: number | null;
  cvDownloaded?: boolean;
  contactRevealed?: boolean;
}
export interface ApplicantDetail extends Applicant {
  profile: Record<string, unknown> | null;
  answers: { questionId: string; prompt: string; answer: unknown; dealBreaker: boolean; expected: string | null; meetsExpected: boolean | null }[];
}
const jobPath = (c: string, j: string) => `/companies/${c}/jobs/${j}/applications`;
export const listApplicants = (c: string, j: string, state = "") =>
  api<Paged<Applicant>>(`${jobPath(c, j)}?limit=50${state ? `&state=${state}` : ""}`);
/** Opening an applicant marks it Reviewed and logs the CV view (the candidate's "picked up" alert). */
export const getApplicant = (c: string, j: string, a: string) => api<ApplicantDetail>(`${jobPath(c, j)}/${a}`);
export const setApplicantState = (c: string, j: string, a: string, state: Applicant["state"]) =>
  api<Applicant>(`${jobPath(c, j)}/${a}`, { method: "PATCH", body: { state } });
export const cvLink = (c: string, j: string, a: string) => api<{ url: string }>(`${jobPath(c, j)}/${a}/cv-download`, { method: "POST" });
export const revealContact = (c: string, j: string, a: string) =>
  api<{ email: string | null; phone: string | null }>(`${jobPath(c, j)}/${a}/contact`, { method: "POST" });

// ---------- messages ----------
export interface Conversation {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle?: string;
  candidateName?: string;
  lastMessage: { body: string; senderId: string; createdAt: string } | null;
  unread: number;
  lastMessageAt: string;
}
export interface Message {
  id: string;
  senderId: string;
  body: string;
  attachment: { name: string } | null;
  createdAt: string;
}
export const listConversations = (c: string) => api<Paged<Conversation>>(`/companies/${c}/conversations?limit=50`);
export const listMessages = (id: string) => api<Paged<Message>>(`/conversations/${id}/messages?limit=100`);
export const markConversationRead = (id: string) => api<{ unread: number }>(`/conversations/${id}/read`, { method: "POST" });
export const replyMessage = (id: string, body: string) => api<Message>(`/conversations/${id}/messages`, { method: "POST", body: { body } });
/** The first message to an applicant opens the conversation. */
export const startConversation = (c: string, applicationId: string, body: string) =>
  api<Message & { conversationId: string }>(`/companies/${c}/applications/${applicationId}/messages`, { method: "POST", body: { body } });

// ---------- company page ----------
export interface CompanyView {
  id: string;
  name: string;
  about: string | null;
  website: string | null;
  size: string | null;
  countryCode: string;
  verified: boolean;
  industry: { id: string; name: string } | null;
}
export const getCompany = (id: string) => api<CompanyView>(`/companies/${id}`);
export const updateCompany = (id: string, body: Record<string, unknown>) => api<CompanyView>(`/companies/${id}`, { method: "PATCH", body });
