import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CountryCode, Job, PipelineStage } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const COUNTRIES: Record<
  CountryCode,
  { label: string; currency: string; flag: string; rate: number; locale: string; dial: string }
> = {
  LK: { label: "Sri Lanka", currency: "LKR", flag: "🇱🇰", rate: 1, locale: "en-LK", dial: "+94" },
  AE: { label: "UAE", currency: "AED", flag: "🇦🇪", rate: 0.0129, locale: "en-AE", dial: "+971" },
  UK: { label: "United Kingdom", currency: "GBP", flag: "🇬🇧", rate: 0.0026, locale: "en-GB", dial: "+44" },
  GL: { label: "Global", currency: "USD", flag: "🌐", rate: 0.0034, locale: "en-US", dial: "+1" },
};

export function money(lkrAmount: number, country: CountryCode, fractionDigits = 0) {
  const c = COUNTRIES[country];
  const value = lkrAmount * c.rate;
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
  return `${c.currency} ${formatted}`;
}

export function formatSalary(job: Pick<Job, "salary">, country: CountryCode) {
  if (!job.salary.max) return "Salary not shown";
  const period = job.salary.period === "month" ? "/mo" : "/yr";
  return `${money(job.salary.min, country)} – ${money(job.salary.max, country)} ${period}`;
}

export function timeAgo(iso: string) {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  if (Number.isNaN(then)) return iso;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}

export function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${d.toLocaleTimeString(
    "en-GB",
    { hour: "2-digit", minute: "2-digit" },
  )}`;
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function daysFromNow(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}

export function stageColor(stage: PipelineStage) {
  const map: Record<PipelineStage, string> = {
    "Application Received": "info",
    Screening: "info",
    Shortlisted: "warning",
    Interview: "warning",
    Decision: "warning",
    Offer: "success",
    Hired: "success",
    Rejected: "destructive",
    Withdrawn: "muted",
    "On Hold": "muted",
  };
  return map[stage];
}

export function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function pluralize(count: number, single: string, plural?: string) {
  return `${count} ${count === 1 ? single : plural ?? `${single}s`}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function percent(part: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain") {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function experienceLabel(min: number, max?: number, mode: "exact" | "minimum" | "range" = "minimum") {
  if (mode === "exact") return `${min} year${min === 1 ? "" : "s"} experience`;
  if (mode === "range") return `${min}–${max ?? min + 2} years experience`;
  return `${min}+ years experience`;
}
