"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  Clock,
  MapPin,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Job, MatchRow, MatchStatus } from "@/types";
import { isPublicJob } from "@/lib/public";
import { cn, experienceLabel, formatDate, formatSalary, timeAgo } from "@/lib/utils";
import { Badge, Card, ScoreRing } from "@/components/shared/ui";

export function CompanyBadge({
  companyId,
  showName = false,
  className,
}: {
  companyId: string;
  showName?: boolean;
  className?: string;
}) {
  const company = usePlatformStore((s) => s.companies.find((c) => c.id === companyId));
  if (!company) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-white"
        style={{ backgroundColor: company.logoColor }}
      >
        {company.initials}
      </span>
      {showName && <span className="text-xs font-medium">{company.name}</span>}
      {company.verified && (
        <span title="Verified employer" className="flex items-center">
          <BadgeCheck className="h-3.5 w-3.5 text-accent" />
          <span className="sr-only">Verified employer</span>
        </span>
      )}
    </span>
  );
}

export function VerificationBadge({ companyId }: { companyId: string }) {
  const company = usePlatformStore((s) => s.companies.find((c) => c.id === companyId));
  if (!company) return null;
  if (company.verified) {
    return (
      <Badge tone="success" className="gap-1">
        <BadgeCheck className="h-3 w-3" /> Verified
      </Badge>
    );
  }
  return (
    <Badge tone="warning" className="gap-1">
      <ShieldAlert className="h-3 w-3" /> Unverified
    </Badge>
  );
}

export function JobCard({
  job,
  matchScore,
  onSelect,
  active,
  compact,
  href,
}: {
  job: Job;
  matchScore?: number;
  onSelect?: () => void;
  active?: boolean;
  compact?: boolean;
  href?: string;
}) {
  const country = usePlatformStore((s) => s.country);
  const storeCompany = usePlatformStore((s) => s.companies.find((c) => c.id === job.companyId));
  const company = isPublicJob(job) ? job.company : storeCompany;
  const candidateId = usePlatformStore((s) => s.session.candidateId);
  const saved = usePlatformStore((s) =>
    s.candidates.find((c) => c.id === candidateId)?.savedJobIds.includes(job.id),
  );
  const toggleSave = usePlatformStore((s) => s.toggleSaveJob);
  const expired = new Date(job.deadline).getTime() < Date.now();
  const link = href ?? `/jobs/${job.id}`;

  return (
    <div
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect();
              }
            }
          : undefined
      }
      className={cn(
        "group relative rounded-xl border bg-card transition-all duration-150",
        onSelect && "cursor-pointer",
        active
          ? "border-foreground/25 bg-muted/20 shadow-lift"
          : "border-border hover:border-muted-foreground/30",
      )}
    >
      {active && <span className="absolute inset-y-3 left-0 w-[2px] rounded-full bg-accent" />}
      <div className={cn("flex items-start gap-3", compact ? "p-3.5" : "p-4")}>
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white ring-1 ring-inset ring-black/10"
          style={{ backgroundColor: company?.logoColor ?? "#0f766e" }}
        >
          {company?.initials ?? "C"}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="line-clamp-2 text-[14px] font-semibold leading-[1.35] tracking-[-0.01em] group-hover:text-foreground">
                {job.title}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                <span className="truncate font-medium text-foreground/75">{company?.name}</span>
                {company?.verified && <BadgeCheck className="h-3 w-3 shrink-0 text-accent" />}
                <span aria-hidden className="text-border">/</span>
                <span className="truncate">{job.industry}</span>
              </div>
            </div>
            {candidateId && !isPublicJob(job) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSave(candidateId, job.id);
                }}
                aria-label={saved ? "Remove from saved jobs" : "Save job"}
                className={cn(
                  "focus-ring relative z-10 -mr-1 rounded-md p-1.5 transition",
                  saved ? "text-accent" : "text-muted-foreground/60 hover:bg-muted hover:text-foreground",
                )}
              >
                <Bookmark className={cn("h-3.5 w-3.5", saved && "fill-current")} />
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {job.location.islandWide ? "Island Wide" : job.location.city}
            </span>
            <span aria-hidden className="text-border">·</span>
            <span>{job.workArrangement}</span>
            <span aria-hidden className="text-border">·</span>
            <span>{job.employmentType}</span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="tnum inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
              {formatSalary(job, country)}
            </span>
            {matchScore !== undefined ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                  matchScore >= 70
                    ? "border-accent/25 bg-accent/10 text-accent"
                    : matchScore >= 45
                      ? "border-warning/25 bg-warning-soft text-warning"
                      : "border-border bg-muted text-muted-foreground",
                )}
              >
                <Sparkles className="h-2.5 w-2.5" /> {matchScore}% match
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                {isPublicJob(job) && !job.experience.min ? "" : experienceLabel(job.experience.min, job.experience.max, job.experience.mode)}
              </span>
            )}
          </div>

          {!compact && (
            <div className="mt-2.5 flex items-center justify-between border-t border-border/70 pt-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-2.5 w-2.5" /> {timeAgo(job.publishedAt ?? job.createdAt)}
              </span>
              <span className={cn(expired && "font-medium text-destructive")}>
                {expired ? "Deadline passed" : `Closes ${formatDate(job.deadline)}`}
              </span>
            </div>
          )}
        </div>
      </div>
      {!onSelect && (
        <Link href={link} className="absolute inset-0 rounded-xl" aria-label={`View ${job.title}`} />
      )}
    </div>
  );
}

export function PaymentBadge({ state }: { state: "Pending" | "Paid" | "Failed" | "Refunded" }) {
  const tone = state === "Paid" ? "success" : state === "Failed" ? "destructive" : state === "Refunded" ? "info" : "warning";
  return (
    <span title="Payment state — separate from publication">
      <Badge tone={tone}>Payment: {state}</Badge>
    </span>
  );
}

export function PublicationBadge({ state }: { state: "Draft" | "Live" | "Paused" | "Closed" | "Expired" }) {
  const tone = state === "Live" ? "success" : state === "Draft" ? "muted" : state === "Paused" ? "warning" : state === "Closed" ? "destructive" : "muted";
  return (
    <span title="Publication state — separate from payment">
      <Badge tone={tone} dot={state === "Live"}>
        Publication: {state}
      </Badge>
    </span>
  );
}

export function statusTone(status: MatchStatus): "success" | "info" | "muted" | "destructive" | "warning" {
  switch (status) {
    case "Meets":
      return "success";
    case "Relevant evidence":
      return "warning";
    case "Unknown":
      return "muted";
    case "Below requirement":
      return "destructive";
  }
}

/**
 * Requirement-by-requirement comparison matrix.
 * Each row pairs one job requirement with the candidate evidence and a status.
 */
export function MatchTable({
  rows,
  title = "How you match",
  compact,
}: {
  rows: MatchRow[];
  title?: string;
  compact?: boolean;
}) {
  const met = rows.filter((r) => r.status === "Meets").length;
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-3.5 py-2.5">
        <p className="text-xs font-semibold tracking-[-0.01em]">{title}</p>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span className="tnum">
            {met}/{rows.length} met
          </span>
          <span aria-hidden className="text-border">·</span>
          <span>Evidence linked</span>
        </div>
      </div>

      <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto] gap-3 border-b border-border/70 bg-card px-3.5 py-1.5 sm:grid">
        <span className="micro-label">Requirement</span>
        <span className="micro-label">Candidate evidence</span>
        <span className="micro-label text-right">Result</span>
      </div>

      <div className="divide-y divide-border/70">
        {rows.map((row) => (
          <div
            key={row.id}
            className={cn(
              "grid gap-1.5 px-3.5 py-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto] sm:items-start sm:gap-3",
              compact && "py-2.5",
            )}
          >
            <div className="min-w-0">
              <p className="text-[12px] font-medium leading-snug text-foreground">{row.requirement}</p>
              <span
                className={cn(
                  "mt-1 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]",
                  row.type === "Required"
                    ? "border-foreground/15 bg-muted text-foreground/70"
                    : "border-border bg-card text-muted-foreground",
                )}
              >
                {row.type}
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-[11px] leading-relaxed text-muted-foreground">{row.evidence}</p>
              {row.citation !== "—" && (
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/60">{row.citation}</p>
              )}
            </div>

            <div className="sm:flex sm:justify-end">
              <Badge tone={statusTone(row.status)} dot={row.status === "Meets"}>
                {row.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchSummary({ result }: { result: { score: number; meets: number; gaps: number; unknowns: number } }) {
  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-border bg-card p-3.5">
      <ScoreRing score={result.score} />
      <div className="min-w-0 text-xs leading-relaxed">
        <p className="text-[13px] font-semibold tracking-[-0.01em] text-foreground">
          {result.meets} requirement{result.meets === 1 ? "" : "s"} met
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-warning" /> {result.unknowns} unknown
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-destructive" /> {result.gaps} below requirement
          </span>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground/80">No automatic rejection is applied to this score.</p>
      </div>
    </div>
  );
}

export function CompanyRow({ companyId }: { companyId: string }) {
  const company = usePlatformStore((s) => s.companies.find((c) => c.id === companyId));
  const jobs = usePlatformStore((s) => s.jobs.filter((j) => j.companyId === companyId && j.publicationState === "Live"));
  if (!company) return null;
  return (
    <Card className="p-4 transition hover:border-muted-foreground/30">
      <div className="flex items-start gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white ring-1 ring-inset ring-black/10"
          style={{ backgroundColor: company.logoColor }}
        >
          {company.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href={`/companies/${company.id}`} className="text-[14px] font-semibold tracking-[-0.01em] hover:underline">
              {company.name}
            </Link>
            <VerificationBadge companyId={company.id} />
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{company.industry}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            <MapPin className="mr-1 inline h-3 w-3" />
            {company.locations.join(" · ")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-muted-foreground">
              <Briefcase className="h-2.5 w-2.5" /> {jobs.length} open role{jobs.length === 1 ? "" : "s"}
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-muted-foreground">
              <Building2 className="h-2.5 w-2.5" />
              {company.createdAt ? `Since ${new Date(company.createdAt).getFullYear()}` : ""}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
