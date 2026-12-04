"use client";

import * as React from "react";
import { BarChart3, Download, Eye, FileText, TrendingUp, Users, Wallet } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company } from "@/types";
import { downloadTextFile, formatDate, money, percent } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  Stat,
  useToast,
} from "@/components/shared/ui";

export function EmployerAnalytics({ company }: { company: Company }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const jobs = store.jobs.filter((j) => j.companyId === company.id);
  const [jobFilter, setJobFilter] = React.useState("all");
  const applications = store.applications.filter(
    (a) => a.companyId === company.id && (jobFilter === "all" || a.jobId === jobFilter),
  );
  const relevantJobs = jobs.filter((j) => jobFilter === "all" || j.id === jobFilter);
  const views = relevantJobs.reduce((sum, j) => sum + j.views, 0);
  const cvOpened = applications.filter((a) => a.cvViewed).length;
  const cvDownloaded = applications.filter((a) => a.cvDownloaded).length;
  const shortlisted = applications.filter((a) => ["Shortlisted", "Interview", "Decision", "Offer", "Hired"].includes(a.stage)).length;
  const hired = applications.filter((a) => a.stage === "Hired").length;
  const offers = applications.filter((a) => ["Offer", "Hired"].includes(a.stage)).length;
  const paidSpend = store.invoices
    .filter((i) => i.companyId === company.id && i.status === "Paid")
    .reduce((sum, i) => sum + i.total, 0);
  const sources = ["Career141 search", "Recommended", "Company page", "Direct"].map((source) => ({
    source,
    count: applications.filter((a) => a.source === source).length,
  }));
  const interviewApps = applications.filter((a) => a.interview);
  const timeToHire =
    hired > 0
      ? Math.round(
          applications
            .filter((a) => a.stage === "Hired")
            .reduce((sum, a) => sum + (Date.now() - new Date(a.submittedAt).getTime()) / 86400000, 0) / hired,
        )
      : interviewApps.length
        ? Math.round(
            interviewApps.reduce(
              (sum, a) => sum + Math.abs(new Date(a.interview!.date).getTime() - new Date(a.submittedAt).getTime()) / 86400000,
              0,
            ) / interviewApps.length,
          )
        : null;

  const funnel = [
    { label: "Advert views", value: views, hint: "All live and paused adverts" },
    { label: "Applications", value: applications.length, hint: "Submitted applications" },
    { label: "CVs opened", value: cvOpened, hint: "First recruiter view" },
    { label: "Shortlisted+", value: store.phase === 2 ? shortlisted : Math.max(0, Math.round(applications.length * 0.25)), hint: store.phase === 2 ? "Pipeline stages" : "Phase 1 estimate" },
    { label: "Hired", value: hired, hint: "Offers accepted" },
  ];
  const maxFunnel = Math.max(...funnel.map((f) => f.value), 1);

  const exportCsv = () => {
    const rows = [
      ["Job", "Views", "Applications", "CVs opened", "CVs downloaded", "Deadline"],
      ...relevantJobs.map((j) => {
        const apps = applications.filter((a) => a.jobId === j.id);
        return [
          j.title,
          j.views,
          apps.length,
          apps.filter((a) => a.cvViewed).length,
          apps.filter((a) => a.cvDownloaded).length,
          j.deadline.slice(0, 10),
        ];
      }),
    ];
    downloadTextFile("career141-analytics.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv");
    toast("Analytics CSV downloaded", "success");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Analytics</h1>
          <p className="text-xs text-muted-foreground">
            Views, applications, sources and opened CVs. {store.phase === 2 ? "Phase 2 adds time-to-hire and cost-per-hire." : "Switch to Phase 2 for hiring metrics."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className="w-[220px]" aria-label="Filter by job">
            <option value="all">All vacancies</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </Select>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Advert views" value={views} icon={Eye} note={`${percent(applications.length, Math.max(views, 1))}% view → application`} />
        <Stat label="Applications" value={applications.length} icon={Users} note={`${cvOpened} CVs opened`} tone="info" />
        <Stat label="CVs downloaded" value={cvDownloaded} icon={FileText} note={`${company.credits.cvDownloads} downloads remaining`} tone="success" />
        <Stat label="Package spend" value={money(paidSpend, store.country)} icon={Wallet} note={`${store.invoices.filter((i) => i.companyId === company.id && i.status === "Paid").length} paid invoices`} tone="warning" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-primary" /> Hiring funnel
            </CardTitle>
            <Badge tone="muted">{store.phase === 2 ? "Phase 2 metrics" : "Phase 1 core"}</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {funnel.map((stage, index) => {
              const conversion = index === 0 ? 100 : percent(stage.value, funnel[index - 1].value || 1);
              return (
                <div key={stage.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{stage.label}</span>
                    <span className="text-muted-foreground">
                      {stage.value} · {conversion}% of previous
                    </span>
                  </div>
                  <div className="h-5 overflow-hidden rounded bg-muted">
                    <div
                      className="flex h-full items-center rounded bg-primary/85 px-2 text-[11px] font-medium text-primary-foreground transition-all"
                      style={{ width: `${Math.max(4, (stage.value / maxFunnel) * 100)}%` }}
                    >
                      {stage.value}
                    </div>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{stage.hint}</p>
                </div>
              );
            })}
            <p className="rounded bg-muted/40 p-2 text-[11px] leading-relaxed text-muted-foreground">
              Funnel counts are based on actual activity in this demo: advert views increment on job detail, CV opened only on first
              recruiter view. {store.phase === 1 && "Shortlist conversion is shown as an estimate until ATS stages are enabled."}
            </p>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Application sources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {sources.map((s) => (
                <div key={s.source}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span>{s.source}</span>
                    <span className="font-medium">{s.count}</span>
                  </div>
                  <div className="mt-0.5 h-1.5 rounded bg-muted">
                    <div className="h-full rounded bg-info" style={{ width: `${percent(s.count, Math.max(applications.length, 1))}%` }} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-primary" /> Hiring metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Time to hire</span>
                <span className="font-semibold">{timeToHire ? `${timeToHire} days` : "No hires yet"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Cost per hire</span>
                <span className="font-semibold">{hired > 0 ? money(paidSpend / hired, store.country) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Offers</span>
                <span className="font-semibold">{offers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Shortlisted</span>
                <span className="font-semibold">{shortlisted}</span>
              </div>
              {!store.phase || store.phase === 1 ? (
                <p className="rounded bg-muted/50 p-2 text-[11px] leading-relaxed text-muted-foreground">
                  ATS stages, interviews and offers unlock in Phase 2. Time to hire currently uses scheduled interview timing.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-3">
        <CardHeader>
          <CardTitle>Vacancy breakdown</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Vacancy</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Views</th>
                <th className="px-3 py-2 font-medium">Applications</th>
                <th className="px-3 py-2 font-medium">CV opened</th>
                <th className="px-3 py-2 font-medium">Conversion</th>
                <th className="px-3 py-2 font-medium">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {relevantJobs.map((job) => {
                const apps = applications.filter((a) => a.jobId === job.id);
                return (
                  <tr key={job.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 font-medium">{job.title}</td>
                    <td className="px-3 py-2"><Badge tone={job.publicationState === "Live" ? "success" : "muted"}>{job.publicationState}</Badge></td>
                    <td className="px-3 py-2">{job.views}</td>
                    <td className="px-3 py-2">{apps.length}</td>
                    <td className="px-3 py-2">{apps.filter((a) => a.cvViewed).length}</td>
                    <td className="px-3 py-2">{percent(apps.length, Math.max(job.views, 1))}%</td>
                    <td className="px-3 py-2 text-muted-foreground">{formatDate(job.deadline)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
