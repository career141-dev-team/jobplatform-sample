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
