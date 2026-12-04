"use client";

import Link from "next/link";
import * as React from "react";
import { Briefcase, ExternalLink, Flag, ShieldAlert } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Job } from "@/types";
import { formatDate } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  LinkButton,
  Modal,
  Select,
  Tabs,
  Textarea,
  useToast,
} from "@/components/shared/ui";
import { PaymentBadge, PublicationBadge } from "@/components/shared/JobBits";

export function AdminJobs() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("reported");
  const [moderateJob, setModerateJob] = React.useState<Job | null>(null);
  const [reportId, setReportId] = React.useState<string | undefined>(undefined);
  const [action, setAction] = React.useState<"keep" | "edits" | "remove">("keep");
  const [message, setMessage] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const reports = store.jobReports.filter((r) => r.status === "Open");
  const jobs = store.jobs.filter((j) => (statusFilter === "all" ? true : j.publicationState === statusFilter));

  const openModeration = (job: Job, report?: string) => {
    setModerateJob(job);
    setReportId(report);
    setAction("keep");
    setMessage("Reviewed the live advert and company details. The job remains compliant with Career141 policy.");
  };

  const submit = () => {
    if (!moderateJob) return;
    if (!message.trim()) {
      toast("Add an explanation for the employer.", "error");
      return;
    }
    const result = store.moderateJob({ jobId: moderateJob.id, reportId, action, message });
    toast(result.message, result.ok ? "success" : "error");
    setModerateJob(null);
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Jobs & moderation</h1>
        <p className="text-xs text-muted-foreground">
          Review reported or suspicious jobs after publication. Keep live, request edits, or remove with an explanation.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "reported", label: "Reported jobs", count: reports.length },
          { id: "all", label: "All vacancies", count: store.jobs.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "reported" && (
        <div className="grid gap-3">
          {reports.map((report) => {
            const job = store.jobs.find((j) => j.id === report.jobId);
            const company = store.companies.find((c) => c.id === job?.companyId);
            const candidate = store.candidates.find((c) => c.id === report.candidateId);
            if (!job || !company) return null;
            return (
              <Card key={report.id}>
                <CardContent className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold">
                        <Flag className="h-3 w-3 text-destructive" /> {job.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {company.name} · reported by {candidate?.name ?? "a candidate"} · {formatDate(report.at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <PublicationBadge state={job.publicationState} />
                      <PaymentBadge state={job.paymentState} />
                      <Badge tone="destructive">{report.reason}</Badge>
                    </div>
                  </div>
                  <p className="rounded border border-border bg-muted/30 p-2 text-xs leading-relaxed text-muted-foreground">
                    “{report.detail}”
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/jobs/${job.id}`} target="_blank" className="text-[11px] font-medium text-primary hover:underline">
                      <ExternalLink className="mr-1 inline h-2.5 w-2.5" /> View live advert
                    </Link>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] text-muted-foreground">
                      {job.salary.min > 0 ? `${(job.salary.min / 1000).toFixed(0)}k–${(job.salary.max / 1000).toFixed(0)}k LKR/mo` : "No salary"}
                    </span>
                    <div className="ml-auto flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setModerateJob(job);
                          setReportId(report.id);
                          setAction("keep");
                          setMessage("Reviewed the live advert and company details. The job remains compliant with Career141 policy.");
                        }}
                      >
                        Review & decide
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {reports.length === 0 && (
            <Card>
              <EmptyState icon={Flag} title="No open reports" description="Reported jobs appear here for moderation." />
            </Card>
          )}
        </div>
      )}

      {tab === "all" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>All vacancies</CardTitle>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-[170px]" aria-label="Filter status">
              <option value="all">All publication states</option>
              <option value="Live">Live</option>
              <option value="Draft">Draft</option>
              <option value="Paused">Paused</option>
              <option value="Closed">Closed</option>
            </Select>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Vacancy</th>
                  <th className="px-3 py-2 font-medium">Company</th>
                  <th className="px-3 py-2 font-medium">States</th>
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 font-medium">Applicants</th>
                  <th className="px-3 py-2 font-medium">Reports</th>
                  <th className="px-3 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((job) => {
                  const company = store.companies.find((c) => c.id === job.companyId);
                  const open = store.jobReports.filter((r) => r.jobId === job.id && r.status === "Open").length;
                  return (
                    <tr key={job.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2">
                        <Link href={`/jobs/${job.id}`} className="font-medium hover:text-primary">{job.title}</Link>
                        <p className="text-[11px] text-muted-foreground">{job.jobFunction} · closes {formatDate(job.deadline)}</p>
                      </td>
                      <td className="px-3 py-2">{company?.name}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col items-start gap-1">
                          <PublicationBadge state={job.publicationState} />
                          <PaymentBadge state={job.paymentState} />
                        </div>
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">{job.location.islandWide ? "Island Wide" : job.location.city}</td>
                      <td className="px-3 py-2">{store.applications.filter((a) => a.jobId === job.id).length}</td>
                      <td className="px-3 py-2">
                        {open > 0 ? <Badge tone="destructive">{open} open</Badge> : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button size="sm" variant="outline" onClick={() => openModeration(job)}>
                          Moderate
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {jobs.length === 0 && <EmptyState icon={Briefcase} title="No vacancies in this filter" />}
        </Card>
      )}

      <Modal
        open={Boolean(moderateJob)}
        onClose={() => setModerateJob(null)}
        title="Moderation decision"
        description={moderateJob ? `${moderateJob.title} · ${store.companies.find((c) => c.id === moderateJob.companyId)?.name}` : ""}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModerateJob(null)}>Cancel</Button>
            <Button variant={action === "remove" ? "destructive" : "primary"} onClick={submit}>
              {action === "remove" ? "Remove job & notify" : action === "edits" ? "Request edits" : "Keep live"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Decision" required>
            <Select
              value={action}
              onChange={(e) => {
                const next = e.target.value as typeof action;
                setAction(next);
                setMessage(
                  next === "remove"
                    ? "Removed after review: the advert does not meet Career141 content and salary transparency policy."
                    : next === "edits"
                      ? "Please update the salary information and resubmit. The advert is paused while edits are made."
                      : "Reviewed the live advert and company details. The job remains compliant with Career141 policy.",
                );
              }}
            >
              <option value="keep">Keep live — no policy breach</option>
              <option value="edits">Request edits — pause advert</option>
              <option value="remove">Remove job — close advert</option>
            </Select>
          </Field>
          <Field label="Explanation sent to the employer" required>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
          </Field>
          <div className="rounded-md border border-border bg-muted/30 p-2 text-[11px] leading-relaxed text-muted-foreground">
            <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
              <ShieldAlert className="h-3 w-3 text-warning" /> Effect
            </p>
            {action === "keep" && "The report is marked resolved and the advert stays live. The employer is informed."}
            {action === "edits" && "The advert is paused and the employer can edit and relist after review."}
            {action === "remove" && "The advert closes immediately and applicants see the vacancy closed. Payment records are retained."}
            The decision and explanation are written to the audit log.
          </div>
          {moderateJob && (
            <LinkButton href={`/jobs/${moderateJob.id}`} variant="ghost" size="sm">
              <ExternalLink className="h-3 w-3" /> Open public advert
            </LinkButton>
          )}
        </div>
      </Modal>
    </div>
  );
}
