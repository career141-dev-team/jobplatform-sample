"use client";

import Link from "next/link";
import { BadgeCheck, Briefcase, Clock, MapPin, ShieldAlert, Sparkles, Wallet } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Job } from "@/types";
import { isPublicJob } from "@/lib/public";
import { cn, experienceLabel, formatDate, formatSalary, timeAgo } from "@/lib/utils";
import { Badge, Card, ScoreRing } from "@/components/shared/ui";

export function VerificationBadge({ verified }: { verified: boolean }) {
  if (verified) {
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
  const company = isPublicJob(job) ? job.company : undefined;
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

