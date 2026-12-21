// The staff screens on the real backend (DEMO-10). Every call needs the staff sign-in; the API checks the staff role.
import { api } from "@/lib/api";
import type { Paged } from "@/lib/candidate";

/** GET /auth/2fa. Staff must have the authenticator set up. */
export const staffTwoStep = () => api<{ totp: boolean; backupCodes: boolean; required: boolean }>("/auth/2fa");

/** GET /admin/queue: only the keys of the staff member's own roles. */
export type Queue = Partial<Record<"companyVerifications" | "heldJobs" | "jobReports" | "cvConflicts" | "openTickets" | "publishErrors" | "paymentIssues" | "searchRequests", number>>;
export const getQueue = () => api<Queue>("/admin/queue");

// ---------- held and reported jobs ----------
export interface HeldJob {
  id: string;
  title: string;
  slug: string;
  holdReasons: string[];
  updatedAt: string;
  company: { id: string; name: string };
}
export interface JobReport {
  id: string;
  reason: string;
  details: string | null;
  createdAt: string;
  job: { id: string; title: string; slug: string; status: string; company: { id: string; name: string } };
}
export const listHeldJobs = () => api<Paged<HeldJob>>("/admin/held-jobs?limit=50");
export const listJobReports = () => api<Paged<JobReport>>("/admin/job-reports?limit=50");

/** GET /admin/jobs/{id}: the whole job (free-form fields are read as plain text only). */
export interface JobReview {
  id: string;
  title: string;
  status: string;
  description?: string;
  employmentType?: string;
  workplaceType?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  holdReasons: string[];
  company: { id: string; name: string; website: string | null; verificationLevel: string };
  reports: { id: string; reason: string; details: string | null; status: string; createdAt: string }[];
}
export const getJobReview = (id: string) => api<JobReview>(`/admin/jobs/${id}`);
export type JobDecision = "KEEP" | "REQUEST_EDITS" | "REMOVE";
export const decideJob = (id: string, decision: JobDecision, reason: string) =>
  api<{ jobId: string; decision: string; status: string }>(`/admin/jobs/${id}/decision`, { method: "POST", body: { decision, reason } });

// ---------- duplicate CVs ----------
export interface CvConflict {
  id: string;
  kind: string;
  status: "OPEN" | "SAME_PERSON" | "DIFFERENT_PEOPLE";
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
  users: { id: string; fullName: string | null; email: string | null; createdAt: string }[];
}
export const listCvConflicts = (status: string) => api<Paged<CvConflict>>(`/admin/cv-conflicts?limit=50&status=${status}`);
export const scanCvConflicts = () => api<{ found: number; created: number }>("/admin/cv-conflicts/scan", { method: "POST" });
export const resolveCvConflict = (id: string, decision: "SAME_PERSON" | "DIFFERENT_PEOPLE", reason: string) =>
  api(`/admin/cv-conflicts/${id}/resolve`, { method: "POST", body: { decision, reason } });

// ---------- support tickets ----------
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";
export interface Ticket {
  id: string;
  subject: string;
  status: TicketStatus;
  name: string | null;
  email: string;
  createdAt: string;
  updatedAt: string;
}
export interface TicketView extends Ticket {
  messages: { id: string; fromStaff: boolean; body: string; internal: boolean; createdAt: string }[];
}
export const listTickets = (status: string) => api<Paged<Ticket>>(`/admin/support-tickets?limit=50${status ? `&status=${status}` : ""}`);
export const getTicket = (id: string) => api<TicketView>(`/admin/support-tickets/${id}`);
export const replyTicket = (id: string, body: string, internal: boolean) =>
  api<TicketView>(`/admin/support-tickets/${id}/replies`, { method: "POST", body: { body, internal } });
export const setTicketStatus = (id: string, status: TicketStatus) =>
  api<TicketView>(`/admin/support-tickets/${id}`, { method: "PATCH", body: { status } });

/** Which staff screens a staff member may open (the API enforces the same: jobs and CVs are moderation, tickets are support). */
export const adminCan = (roles: string[], view: "jobs" | "candidates" | "support") => {
  if (roles.includes("super_admin")) return true;
  return roles.includes(view === "support" ? "support" : "moderation");
};
