// The candidate's own profile and settings on the real backend (DEMO-06). Every call needs the sign-in from DEMO-04.
import * as React from "react";
import { api, saveFile } from "@/lib/api";

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export const AVAILABILITY = [
  ["AVAILABLE_NOW", "Available now"],
  ["ONE_WEEK", "In 1 week"],
  ["ONE_MONTH", "In 1 month"],
  ["ONE_AND_HALF_MONTHS", "In 1½ months"],
  ["TWO_MONTHS", "In 2 months"],
  ["THREE_MONTHS", "In 3 months"],
] as const;

export interface Profile {
  id: string;
  fullName: string | null;
  headline: string | null;
  summary: string | null;
  dateOfBirth: string | null;
  location: { id: string; name: string; type?: string } | null;
  availability: string | null;
  expectedSalary: { amount: number; currency: string } | null;
  openToWork: boolean;
  availabilityConfirmedAt: string | null;
  visibleToRecruiters: boolean;
  profileUpdatedAt: string | null;
  experiences: Experience[];
  educations: Education[];
  skills: { skillId: string; name: string; years: number | null }[];
  preferences: {
    jobFunctionIds: string[];
    locationIds: string[];
    employmentTypes: string[];
    workplaceTypes: string[];
    willingToRelocate: boolean;
  } | null;
  progress: { percent: number; missing: string[] };
}
export interface Experience {
  id: string;
  jobTitle: string;
  companyName: string;
  locationId: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
}
export interface Education {
  id: string;
  educationLevel: { id: string; name: string } | null;
  institution: string;
  fieldOfStudy: string | null;
  startYear: number | null;
  endYear: number | null;
}
export interface Cv {
  id: string;
  label: string | null;
  isMain: boolean;
  file: { id: string; mimeType: string; sizeBytes: number; originalName: string; createdAt: string };
  createdAt: string;
  updatedAt: string;
}
export interface PrefItem {
  group: string;
  channel: string;
  enabled: boolean;
  frequency?: string | null;
}
export interface SavedSearch {
  id: string;
  name: string;
  query: Record<string, unknown>;
  createdAt: string;
}

export const getProfile = () => api<Profile>("/me/profile");
export const patchProfile = (body: Record<string, unknown>) => api<Profile>("/me/profile", { method: "PATCH", body });
export const setSkills = (skills: { skillId: string; years?: number | null }[]) =>
  api<Profile>("/me/profile/skills", { method: "PUT", body: { skills } });
export const setPreferences = (body: Record<string, unknown>) => api<Profile>("/me/profile/preferences", { method: "PUT", body });
export const addItem = (kind: "experiences" | "educations", body: Record<string, unknown>) =>
  api<Profile>(`/me/profile/${kind}`, { method: "POST", body });
export const editItem = (kind: "experiences" | "educations", id: string, body: Record<string, unknown>) =>
  api<Profile>(`/me/profile/${kind}/${id}`, { method: "PATCH", body });
export const removeItem = (kind: "experiences" | "educations", id: string) =>
  api<Profile>(`/me/profile/${kind}/${id}`, { method: "DELETE" });

// ---------- CVs ----------
export const listCvs = () => api<Cv[]>("/me/cvs");
export function uploadCv(file: File) {
  const form = new FormData();
  form.append("file", file);
  return api<Cv>("/me/cvs", { method: "POST", body: form });
}
export const makeMainCv = (id: string) => api<Cv>(`/me/cvs/${id}/main`, { method: "POST" });
export const deleteCv = (id: string) => api(`/me/cvs/${id}`, { method: "DELETE" });
export async function downloadCv(cv: Cv) {
  const { url } = await api<{ url: string }>(`/me/cvs/${cv.id}/link`);
  await saveFile(url, cv.file.originalName);
}

// ---------- phone ----------
export const sendPhoneCode = (phone: string, captchaToken?: string) =>
  api<{ sent: boolean; backup: "email" | "none" }>("/me/phone/code", { method: "POST", body: { phone, captchaToken } });
export const sendPhoneCodeByEmail = (phone: string) => api("/me/phone/code/email", { method: "POST", body: { phone } });
export const verifyPhone = (phone: string, code: string) =>
  api<{ phoneVerified: boolean }>("/me/phone/verify", { method: "POST", body: { phone, code } });

// ---------- alerts, notifications, privacy ----------
export const listSavedSearches = () => api<Paged<SavedSearch>>("/me/saved-searches?limit=50");
export const createSavedSearch = (name: string, query: Record<string, unknown>) =>
  api<SavedSearch>("/me/saved-searches", { method: "POST", body: { name, query } });
export const deleteSavedSearch = (id: string) => api(`/me/saved-searches/${id}`, { method: "DELETE" });
export const listJobAlerts = () => api<Paged<{ id: string; reason: string; createdAt: string; job: unknown }>>("/me/job-alerts?limit=20");

export const getNotificationPrefs = () => api<{ items: PrefItem[] }>("/notifications/preferences");
export const putNotificationPrefs = (items: PrefItem[]) =>
  api<{ items: PrefItem[] }>("/notifications/preferences", { method: "PUT", body: { items } });

export const getConsents = () => api<{ type: string; granted: boolean }[]>("/me/consents");
export const setMarketing = (granted: boolean) => api("/me/consents/marketing", { method: "PUT", body: { granted } });
export async function downloadMyData() {
  const { url } = await api<{ url: string }>("/me/data-exports", { method: "POST" });
  await saveFile(url, "career141-my-data.json");
}
export const deleteAccount = () => api("/me/account", { method: "DELETE", body: { confirm: "DELETE" } });

// ---------- reference lists used by the profile ----------
export interface Ref {
  id: string;
  name: string;
  slug?: string;
}
export const searchSkills = (q: string) => api<Paged<Ref>>(`/reference/skills?limit=10&q=${encodeURIComponent(q)}`).then((r) => r.items);
export const listEducationLevels = () => api<Paged<Ref>>("/reference/education-levels?limit=50").then((r) => r.items);

/** Run a call on mount and again when `reload` is called. */
export function useCall<T>(load: () => Promise<T>) {
  const [state, set] = React.useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const run = React.useCallback(() => {
    set((s) => ({ ...s, loading: true, error: undefined }));
    return load().then(
      (data) => set({ data, loading: false }),
      (e: Error) => set({ error: e.message, loading: false }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => {
    void run();
  }, [run]);
  return { ...state, reload: run, setData: (data: T) => set({ data, loading: false }) };
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

// ---------- applications (DEMO-07) ----------
export type AppStatus = "DRAFT" | "APPLIED" | "SHORTLISTED" | "ON_HOLD" | "NOT_SELECTED" | "HIRED" | "CLOSED" | "WITHDRAWN";
export const STATUS_LABEL: Record<AppStatus, string> = {
  DRAFT: "Draft",
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  ON_HOLD: "On hold",
  NOT_SELECTED: "Not selected",
  HIRED: "Hired",
  CLOSED: "Job closed",
  WITHDRAWN: "Withdrawn",
};
export interface AppQuestion {
  id: string;
  type: "YES_NO" | "MULTIPLE_CHOICE" | "NUMBER_MIN" | "SINGLE_CHOICE" | "SHORT_TEXT";
  prompt: string;
  options: unknown;
}
export interface TimelineEvent {
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  createdAt: string;
}
export interface Application {
  id: string;
  jobId: string;
  status: AppStatus;
  cvId: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  job: { id: string; slug: string; title: string; companyName: string; applyMethod: "CV" | "QUESTIONS" | "BOTH"; replyWithinDays: number | null };
  questions: AppQuestion[];
  answers: { questionId: string; answer: string }[];
  timeline: TimelineEvent[];
  checklist: { cv: "ok" | "missing" | "not_needed"; answers: { done: number; total: number }; ready: boolean } | null;
  receipt?: { message: string; replyWithinDays: number | null };
}
export interface ApplicationRow {
  id: string;
  status: AppStatus;
  submittedAt: string | null;
  updatedAt: string;
  job: { id: string; slug: string; title: string; companyName: string; status: string };
  lastEvent: { type: string; createdAt: string } | null;
}
export const optionList = (o: unknown): string[] => (Array.isArray(o) ? o.map((x) => String(x)) : []);

export const startApplication = (jobId: string) => api<Application>(`/jobs/${jobId}/applications`, { method: "POST", body: { src: "web" } });
export const getApplication = (id: string) => api<Application>(`/me/applications/${id}`);
export const saveDraft = (id: string, body: { cvId?: string; answers?: { questionId: string; answer: string }[] }) =>
  api<Application>(`/me/applications/${id}`, { method: "PATCH", body });
export const submitApplication = (id: string) => api<Application>(`/me/applications/${id}/submit`, { method: "POST" });
export const withdrawApplication = (id: string) => api<Application>(`/me/applications/${id}/withdraw`, { method: "POST" });
export const listApplications = (q = "") =>
  api<Paged<ApplicationRow>>(`/me/applications?limit=50${q ? `&q=${encodeURIComponent(q)}` : ""}`);

// ---------- saved jobs ----------
export interface SavedJob {
  savedAt: string;
  job: { id: string; slug: string; title: string; status: string; closingDate: string | null; company: { id: string; slug: string; name: string } };
}
export const listSavedJobs = () => api<Paged<SavedJob>>("/me/saved-jobs?limit=50");
export const saveJob = (jobId: string) => api(`/me/saved-jobs/${jobId}`, { method: "PUT" });
export const unsaveJob = (jobId: string) => api(`/me/saved-jobs/${jobId}`, { method: "DELETE" });

// ---------- messages ----------
export interface Conversation {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle?: string;
  companyName?: string;
  lastMessage: { body: string; senderId: string; createdAt: string } | null;
  unread: number;
  lastMessageAt: string | null;
}
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  attachment: { name: string; mimeType: string; sizeBytes: number } | null;
  createdAt: string;
}
export const listConversations = () => api<Paged<Conversation>>("/me/conversations?limit=50");
export const listMessages = (id: string) => api<Paged<Message>>(`/conversations/${id}/messages?limit=50`);
export function sendMessage(id: string, body: string) {
  const form = new FormData(); // the endpoint takes multipart (an optional file is not in the UI yet)
  form.append("body", body);
  return api<Message>(`/conversations/${id}/messages`, { method: "POST", body: form });
}
export const markConversationRead = (id: string) => api<{ unread: number }>(`/conversations/${id}/read`, { method: "POST" });
export const unreadMessages = () => api<{ unread: number; conversations: number }>("/me/messages/unread-count");

// ---------- notifications (the bell) ----------
export interface Notice {
  id: string;
  event: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}
export const listNotices = () => api<Paged<Notice>>("/notifications?limit=20");
export const readNotice = (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" });
export const readAllNotices = () => api("/notifications/read-all", { method: "POST" });

/** Title, line and link for a bell item. Unknown events still show, with a plain title. */
export function noticeText(n: Notice): { title: string; body: string; href: string } {
  const d = n.data ?? {};
  const job = [d.jobTitle, d.companyName].filter((x) => typeof x === "string" && x).join(" at ");
  switch (n.event) {
    case "application.submitted":
      return { title: "Application sent", body: job, href: "/candidate/applications" };
    case "application.not_selected":
      return { title: "Update on your application", body: job, href: "/candidate/applications" };
    case "message.new":
      return { title: "New message", body: "An employer wrote to you.", href: "/candidate/messages" };
    case "job.alert":
    case "jobs.digest":
      return { title: "New jobs for you", body: job, href: "/candidate/jobs" };
    case "job.closed":
      return { title: "A job you applied to closed", body: job, href: "/candidate/applications" };
    case "availability.check_sent":
      return { title: "An employer asks if you are still available", body: job, href: "/candidate" };
    case "contact.responded":
      return { title: "An employer answered your request", body: job, href: "/candidate" };
    case "job.new_at_company":
      return { title: "New job at a company you follow", body: job, href: "/candidate/jobs" };
    case "followup.draft_not_sent":
      return { title: "Your application is not sent yet", body: job, href: "/candidate/applications" };
    case "followup.profile_incomplete":
    case "followup.profile_review":
      return { title: "Check your profile", body: "A complete, current profile helps employers find you.", href: "/candidate/profile" };
    case "followup.email_not_verified":
      return { title: "Verify your email", body: "Enter the code we sent you.", href: "/candidate" };
    case "cv.retention_warning":
      return { title: "Your CVs will be removed soon", body: "You have not used Career141 for a long time.", href: "/candidate/profile" };
    default:
      return { title: n.event.replace(/[._]/g, " ").replace(/^./, (c) => c.toUpperCase()), body: job, href: "/candidate" };
  }
}

/** The bell for a signed-in candidate: the list, the unread number, mark one / all read. Refreshes every minute. */
export function useBell(enabled: boolean) {
  const [items, setItems] = React.useState<Notice[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [messages, setMessages] = React.useState(0);
  const load = React.useCallback(async () => {
    try {
      const [list, count, msgs] = await Promise.all([listNotices(), api<{ unread: number }>("/notifications/unread-count"), unreadMessages()]);
      setItems(list.items);
      setUnread(count.unread);
      setMessages(msgs.unread);
    } catch {
      // the bell stays as it was; the next refresh tries again
    }
  }, []);
  React.useEffect(() => {
    if (!enabled) return;
    void load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [enabled, load]);
  return {
    items,
    unread,
    messages,
    markOne: async (id: string) => {
      await readNotice(id).catch(() => undefined);
      await load();
    },
    markAll: async () => {
      await readAllNotices().catch(() => undefined);
      await load();
    },
  };
}
