"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Archive,
  ArrowUpRight,
  Briefcase,
  Copy,
  ExternalLink,
  Eye,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company, PublicationState } from "@/types";
import { formatDate, formatSalary, timeAgo } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  LinkButton,
  Modal,
  Tabs,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { PaymentBadge, PublicationBadge } from "@/components/shared/JobBits";

const tabs: { id: "all" | PublicationState; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Live", label: "Live" },
  { id: "Draft", label: "Drafts" },
  { id: "Paused", label: "Paused" },
  { id: "Closed", label: "Closed" },
];

export function EmployerJobs({ company }: { company: Company }) {
  const store = usePlatformStore();
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState<(typeof tabs)[number]["id"]>("all");
  const [menuId, setMenuId] = React.useState<string | null>(null);
  const [closeJobId, setCloseJobId] = React.useState<string | null>(null);
  const [deleteJobId, setDeleteJobId] = React.useState<string | null>(null);

  const jobs = store.jobs
    .filter((j) => j.companyId === company.id)
    .filter((j) => (tab === "all" ? true : j.publicationState === tab))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const allJobs = store.jobs.filter((j) => j.companyId === company.id);
  const campaigns = [...new Set(allJobs.filter((j) => j.campaignId).map((j) => j.campaignId))];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Jobs</h1>
          <p className="text-xs text-muted-foreground">
            Create, edit, preview, duplicate, pause, close and renew. Payment and publication states are always shown separately.
          </p>
        </div>
        <LinkButton href="/employer/jobs/new" size="sm">
          <Plus className="h-3.5 w-3.5" /> New vacancy
        </LinkButton>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex-1">
          <Tabs
            tabs={tabs.map((t) => ({
              id: t.id,
              label: t.label,
              count: t.id === "all" ? allJobs.length : allJobs.filter((j) => j.publicationState === t.id).length,
            }))}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
          />
        </div>
        <Badge tone="muted" className="mb-1">
          {company.credits.jobPosts} job credit{company.credits.jobPosts === 1 ? "" : "s"} · {company.credits.cvDownloads} CV downloads
        </Badge>
      </div>

      {campaigns.length > 0 && tab === "all" && (
        <Card className="mb-3 border-amber-500/30 bg-warning-soft/20">
          <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-warning/15 text-warning">
              <Briefcase className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">Consolidated campaign · AutoLanka Service Expansion 2027</p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                One artwork pack is shared across Technician, Service Advisor and Workshop Manager. Each role keeps its own
                requirements, salary and applicant list. Charging is defined per role before launch.
              </p>
            </div>
            <div className="flex gap-2">
              {allJobs
                .filter((j) => j.campaignId)
                .slice(0, 3)
                .map((j) => (
                  <Link
                    key={j.id}
                    href={`/employer/jobs/${j.id}`}
                    className="rounded border border-border bg-card px-2 py-1 text-[11px] font-medium hover:border-primary/40"
                  >
                    {j.title.split(" — ")[0]}
                  </Link>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Vacancy</th>
                <th className="px-3 py-2 font-medium">States</th>
                <th className="px-3 py-2 font-medium">Salary</th>
                <th className="px-3 py-2 font-medium">Views</th>
                <th className="px-3 py-2 font-medium">Applicants</th>
                <th className="px-3 py-2 font-medium">Deadline</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {jobs.map((job) => {
                const apps = store.applications.filter((a) => a.jobId === job.id);
                return (
                  <tr key={job.id} className="align-middle hover:bg-muted/20">
                    <td className="px-3 py-2.5">
                      <Link href={`/employer/jobs/${job.id}`} className="font-medium hover:text-primary">
                        {job.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {job.jobFunction} · {job.location.islandWide ? "Island Wide" : job.location.city} · {job.workArrangement} ·{" "}
                        {job.employmentType}
                      </p>
                      {job.campaignId && <p className="text-[11px] text-warning">{job.campaignName}</p>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col items-start gap-1">
                        <PublicationBadge state={job.publicationState} />
                        <PaymentBadge state={job.paymentState} />
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{formatSalary(job, store.country)}</td>
                    <td className="px-3 py-2.5 text-xs">{job.views}</td>
                    <td className="px-3 py-2.5">
                      <Link href={`/employer/applications?job=${job.id}`} className="text-xs font-medium text-primary hover:underline">
                        {apps.length}
                      </Link>
                      {apps.filter((a) => !a.cvViewed).length > 0 && (
                        <p className="text-[11px] text-warning">{apps.filter((a) => !a.cvViewed).length} unopened</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-muted-foreground">{formatDate(job.deadline)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {job.publicationState === "Draft" && (
                          <Link href={`/employer/jobs/${job.id}`} className={buttonClass("primary", "sm")}>
                            {job.paymentState === "Failed" ? "Retry payment" : "Complete checkout"}
                          </Link>
                        )}
                        {job.publicationState === "Live" && (
                          <Link href={`/jobs/${job.id}`} target="_blank" className={buttonClass("outline", "sm")}>
                            <ExternalLink className="h-3 w-3" /> Preview
                          </Link>
                        )}
                        <div className="relative">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Job actions"
                            onClick={() => setMenuId(menuId === job.id ? null : job.id)}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                          {menuId === job.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
                              <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-md border border-border bg-card py-1 shadow-pop">
                                <MenuItem
                                  icon={RefreshCw}
                                  label="Edit vacancy"
                                  onClick={() => {
                                    setMenuId(null);
                                    router.push(`/employer/jobs/${job.id}`);
                                  }}
                                />
                                <MenuItem
                                  icon={Copy}
                                  label="Duplicate as draft"
                                  onClick={() => {
                                    setMenuId(null);
                                    const result = store.duplicateJob(job.id);
                                    toast(result.message, result.ok ? "success" : "error");
                                  }}
                                />
                                {job.publicationState === "Live" && (
                                  <MenuItem
                                    icon={Pause}
                                    label="Pause"
                                    onClick={() => {
                                      setMenuId(null);
                                      store.setJobPublication(job.id, "Paused");
                                      toast("Vacancy paused — hidden from search but applications retained.", "info");
                                    }}
                                  />
                                )}
                                {job.publicationState === "Paused" && (
                                  <MenuItem
                                    icon={Play}
                                    label="Resume"
                                    onClick={() => {
                                      setMenuId(null);
                                      store.setJobPublication(job.id, "Live");
                                      toast("Vacancy is live again.", "success");
                                    }}
                                  />
                                )}
                                {(job.publicationState === "Closed" || job.publicationState === "Expired") && (
                                  <MenuItem
                                    icon={RefreshCw}
                                    label="Renew"
                                    onClick={() => {
                                      setMenuId(null);
                                      const result = store.renewJob(job.id);
                                      toast(result.message, result.ok ? "info" : "error");
                                      if (result.ok) router.push(`/employer/jobs/${job.id}`);
                                    }}
                                  />
                                )}
                                {job.publicationState === "Draft" ? (
                                  <MenuItem
                                    icon={Trash2}
                                    label="Delete draft"
                                    destructive
                                    onClick={() => {
                                      setMenuId(null);
                                      setDeleteJobId(job.id);
                                    }}
                                  />
                                ) : (
                                  <MenuItem
                                    icon={Archive}
                                    label="Close vacancy"
                                    destructive
                                    onClick={() => {
                                      setMenuId(null);
                                      setCloseJobId(job.id);
                                    }}
                                  />
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {jobs.length === 0 && (
          <EmptyState
            icon={Briefcase}
            title={`No ${tab === "all" ? "" : tab.toLowerCase()} vacancies`}
            description="Create a vacancy in four steps. A successful payment publishes it immediately."
            action={<LinkButton href="/employer/jobs/new" size="sm">Post a vacancy</LinkButton>}
          />
        )}
      </Card>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {allJobs.reduce((s, j) => s + j.views, 0)} total advert views</span>
        <span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3" /> {store.applications.filter((a) => a.companyId === company.id).length} applications</span>
        <span>Last job update {allJobs[0] ? timeAgo(allJobs[0].createdAt) : "—"}</span>
      </div>

      <ConfirmDialog
        open={Boolean(closeJobId)}
        onClose={() => setCloseJobId(null)}
        onConfirm={() => {
          if (!closeJobId) return;
          const result = store.closeJob(closeJobId);
          toast(result.message, result.ok ? "success" : "error");
        }}
        title="Close this vacancy?"
        description="Candidates with applications are notified that the vacancy closed. This is separate from an application rejection."
        confirmLabel="Close vacancy"
        destructive
      />
      <ConfirmDialog
        open={Boolean(deleteJobId)}
        onClose={() => setDeleteJobId(null)}
        onConfirm={() => {
          if (!deleteJobId) return;
          store.deleteDraftJob(deleteJobId);
          toast("Draft deleted.", "info");
        }}
        title="Delete this draft?"
        description="Only drafts can be deleted. This removes the vacancy and its unpaid checkout."
        confirmLabel="Delete draft"
        destructive
      />
    </div>
  );
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  destructive,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-muted ${
        destructive ? "text-destructive" : ""
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
