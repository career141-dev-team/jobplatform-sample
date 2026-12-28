// The public pages read the real backend (DEMO-05). Raw API shapes are turned into the UI's Job / Company types here,
// so the screens keep their layout. A field the API does not give is left empty and the screen hides it (docs/GAPS.md).
import * as React from "react";
import type { Company, EmploymentType, Job, WorkArrangement } from "@/types";

// Public pages need no sign-in, so this is a plain GET: no cookies, no token. (DEMO-04 has the signed-in helper in lib/api.ts.)
export const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
export async function api<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const b = (await res.json().catch(() => ({}))) as { message?: string | string[] };
    throw Object.assign(new Error([b.message].flat().join(" ") || res.statusText), { status: res.status });
  }
  return (await res.json()) as T;
}

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

// ---------- raw shapes (GET /jobs, /jobs/{idOrSlug}, /companies, /companies/{idOrSlug}) ----------
interface RawLocation {
  id: string;
  name: string;
  type: "PROVINCE" | "DISTRICT" | "CITY";
}
interface RawRequirement {
  text: string;
  kind: "SKILL" | "EXPERIENCE" | "EDUCATION" | "LANGUAGE" | "OTHER";
  isRequired: boolean;
  minYears?: number | null;
  skill?: string | null;
  educationLevel?: string | null;
}
interface RawCompanyLite {
  id?: string;
  slug: string;
  name: string;
  website?: string | null;
  verified?: boolean;
  verificationLevel: string;
  industry?: string | null;
  headOffice?: string | null;
}
export interface RawJob {
  id: string;
  slug: string;
  title: string;
  description?: string;
  company: RawCompanyLite;
  employmentType: string;
  workplaceType: string;
  countryCode?: string;
  islandWide: boolean;
  locations: RawLocation[];
  salary: { min: number; max: number; currency: string } | null;
  publishedAt: string | null;
  closingDate: string | null;
  collections: string[];
  featured?: boolean;
  industry?: { name: string } | null;
  jobFunction?: { name: string } | null;
  requirements?: RawRequirement[];
  applyMethod?: string;
  startDate?: string | null;
}
export interface RawCompany {
  id: string;
  slug: string;
  name: string;
  about: string | null;
  website: string | null;
  countryCode: string;
  verificationLevel: string;
  verified: boolean;
  industry: string | { name: string } | null;
  locations: (string | { name: string })[];
  openJobs: number;
  followers: number;
}

const TYPES: Record<string, EmploymentType> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
};
const WORKPLACE: Record<string, WorkArrangement> = { ONSITE: "Onsite", HYBRID: "Hybrid", REMOTE: "Remote" };
export const TYPE_CODES = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [v, k])) as Record<EmploymentType, string>;
export const WORKPLACE_CODES = Object.fromEntries(Object.entries(WORKPLACE).map(([k, v]) => [v, k])) as Record<WorkArrangement, string>;

const COLORS = ["#0f766e", "#1d4ed8", "#9333ea", "#b45309", "#be123c", "#0369a1", "#4d7c0f"];
const initialsOf = (name: string) =>
  name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "C";
const colorOf = (key: string) => COLORS[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]!;
const nameOf = (v: string | { name: string }) => (typeof v === "string" ? v : v.name);

/** A job that came from the API: it carries its company, so no sample store is needed to draw it. */
export type PublicJob = Job & { api: true; company: Company; uuid: string };

type CompanyInput = Pick<RawCompanyLite, "slug" | "name"> & Partial<Omit<RawCompany, "slug" | "name">> & { industry?: string | { name: string } | null };
export function toCompany(c: CompanyInput): Company {
  const verified = Boolean(c.verified);
  return {
    id: c.slug, // the API takes the slug in place of the id
    name: c.name,
    initials: initialsOf(c.name),
    logoColor: colorOf(c.slug),
    industry: c.industry ? nameOf(c.industry) : "",
    verified,
    verificationStatus: verified ? "Verified" : "Unverified",
    about: c.about ?? "",
    website: c.website ?? "",
    locations: (c.locations ?? []).map(nameOf),
    contactName: "",
    workEmail: "",
    phone: "",
    registrationNo: "",
    hiringCountry: "LK",
    createdAt: "",
    kycComplete: verified,
    missingDetails: [],
    team: [],
    credits: { jobPosts: 0, cvDownloads: 0, expiresAt: "" },
  };
}

export function toJob(raw: RawJob): PublicJob {
  const reqs = raw.requirements ?? [];
  const label = (r: RawRequirement) => r.skill ?? r.text;
  const exp = reqs.find((r) => r.kind === "EXPERIENCE" && r.minYears != null);
  const edu = reqs.find((r) => r.kind === "EDUCATION");
  const place = raw.locations[0];
  const company = toCompany(raw.company);
  return {
    api: true,
    company,
    id: raw.slug, // the API takes the slug in place of the id
    uuid: raw.id, // ...except the save and apply calls, which take only the real id
    title: raw.title,
    companyId: company.id,
    jobFunction: raw.jobFunction?.name ?? "",
    industry: raw.industry?.name ?? company.industry,
    location: {
      country: "LK",
      province: "",
      district: "",
      city: raw.islandWide ? "Island Wide" : (place?.name ?? ""),
      islandWide: raw.islandWide,
    },
    workArrangement: WORKPLACE[raw.workplaceType] ?? "Onsite",
    employmentType: TYPES[raw.employmentType] ?? "Full-time",
    headcount: 0, // not in the API: the screens hide it when 0
    deadline: raw.closingDate ?? "",
    experience: { min: exp?.minYears ?? 0, max: exp?.minYears ?? 0, mode: "minimum" },
    requiredSkills: reqs.filter((r) => r.isRequired && r.kind !== "EXPERIENCE" && r.kind !== "EDUCATION").map(label),
    preferredSkills: reqs.filter((r) => !r.isRequired && r.kind !== "EXPERIENCE" && r.kind !== "EDUCATION").map(label),
    education: edu ? (edu.educationLevel ?? edu.text) : "",
    // minor units (cents) -> whole LKR; a job with no pay shown has 0 and the screens hide it
    salary: { min: (raw.salary?.min ?? 0) / 100, max: (raw.salary?.max ?? 0) / 100, period: "month" },
    benefits: [],
    description: raw.description ?? "",
    responsibilities: [],
    collections: (raw.collections ?? []) as unknown as Job["collections"],
    applicationMode: "cv",
    questions: [],
    notificationRecipients: [],
    paymentState: "Paid",
    publicationState: "Live",
    packageId: "",
    usedCredit: false,
    createdAt: raw.publishedAt ?? "",
    publishedAt: raw.publishedAt ?? undefined,
    views: 0,
    featured: raw.featured,
  };
}

export const isPublicJob = (j: Job): j is PublicJob => (j as PublicJob).api === true;

// ---------- calls ----------
export interface JobQuery {
  chip?: string[];
  locationId?: string;
  islandWide?: boolean;
  salaryMin?: number; // whole LKR
  employmentType?: string[];
  workplaceType?: string[];
  industryId?: string[];
  jobFunctionId?: string[];
  collection?: string;
  sort?: "relevance" | "newest";
  page?: number;
  limit?: number;
}

export function queryString(q: Record<string, unknown>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, String(x)));
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

export async function searchJobs(q: JobQuery): Promise<Paged<PublicJob>> {
  const { salaryMin, ...rest } = q;
  const res = await api<Paged<RawJob>>(`/jobs${queryString({ ...rest, salaryMin: salaryMin ? salaryMin * 100 : undefined })}`);
  return { ...res, items: res.items.map(toJob) };
}
/** null = the job does not exist (404). Any other failure is thrown, so the screen can say "try again". */
export const getJob = async (idOrSlug: string) => {
  try {
    return toJob(await api<RawJob>(`/jobs/${encodeURIComponent(idOrSlug)}`));
  } catch (e) {
    if ((e as { status?: number }).status === 404) return null;
    throw e;
  }
};
export async function listCompanies(q: { q?: string; industryId?: string; page?: number; limit?: number }) {
  const res = await api<Paged<RawCompany>>(`/companies${queryString(q)}`);
  return { ...res, items: res.items.map((c) => ({ company: toCompany(c), openJobs: c.openJobs, raw: c })) };
}
export const getCompany = async (idOrSlug: string) => {
  const c = await api<RawCompany>(`/companies/${encodeURIComponent(idOrSlug)}`);
  return { company: toCompany(c), openJobs: c.openJobs, followers: c.followers };
};

// ---------- reference data: loaded once, kept ----------
export interface Ref {
  id: string;
  name: string;
  slug?: string;
}
export interface Place extends Ref {
  type: "PROVINCE" | "DISTRICT" | "CITY";
  parentId: string | null;
}
export interface Reference {
  industries: Ref[];
  jobFunctions: Ref[];
  collections: Ref[];
  provinces: Place[];
}

let reference: Promise<Reference> | undefined;
export function loadReference(): Promise<Reference> {
  reference ??= (async () => {
    const list = <T,>(path: string) => api<Paged<T>>(`${path}${path.includes("?") ? "&" : "?"}limit=50`).then((r) => r.items);
    const [industries, jobFunctions, collections, provinces] = await Promise.all([
      list<Ref>("/reference/industries"),
      list<Ref>("/reference/job-functions"),
      list<Ref>("/reference/collections"),
      list<Place>("/reference/locations?type=PROVINCE"),
    ]);
    return { industries, jobFunctions, collections, provinces };
  })().catch((e) => {
    reference = undefined; // try again next time
    throw e;
  });
  return reference;
}

const children = new Map<string, Promise<Place[]>>();
/** The districts of a province, or the cities of a district. */
export function loadChildren(parentId: string): Promise<Place[]> {
  if (!children.has(parentId)) {
    children.set(parentId, api<Paged<Place>>(`/reference/locations?parentId=${parentId}&limit=50`).then((r) => r.items));
  }
  return children.get(parentId)!;
}

// ---------- a small hook for "load, then show" ----------
export function useLoad<T>(load: () => Promise<T>, deps: React.DependencyList) {
  const [state, set] = React.useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  React.useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true, error: undefined }));
    load().then(
      (data) => live && set({ data, loading: false }),
      (e: Error) => live && set({ error: e.message, loading: false }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function useReference() {
  return useLoad(loadReference, []).data;
}
