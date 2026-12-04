"use client";

import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileWarning,
  Flag,
  Gauge,
  LifeBuoy,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { formatDateTime, money, timeAgo } from "@/lib/utils";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Metric,
  MetricBand,
  PageHeader,
} from "@/components/shared/ui";

export function AdminOverview() {
  const store = usePlatformStore();
  const incompleteCompanies = store.companies.filter((c) => !c.kycComplete || c.missingDetails.length > 0);
  const openReports = store.jobReports.filter((r) => r.status === "Open");
  const failedPayments = store.invoices.filter((i) => i.status === "Failed");
  const openConflicts = store.cvConflicts.filter((c) => c.status === "Open");
  const openTickets = store.tickets.filter((t) => t.status !== "Resolved");
  const liveJobs = store.jobs.filter((j) => j.publicationState === "Live");
  const paidTotal = store.invoices.filter((i) => i.status === "Paid").reduce((s, i) => s + i.total, 0);
  const reviewedApplications = store.applications.reduce((sum, app) => sum + app.internalNotes.length, 0);
  const queues = [
    {
      label: "Incomplete company details",
      count: incompleteCompanies.length,
      href: "/admin/verification",
      icon: ShieldCheck,
      tone: "warning" as const,
      note: "Verification is independent of paid postings.",
    },
    {
      label: "Reported jobs",
      count: openReports.length,
      href: "/admin/jobs",
      icon: Flag,
      tone: "destructive" as const,
      note: "Check the live advert, then keep, edit or remove.",
    },
    {
      label: "Failed payments",
      count: failedPayments.length,
      href: "/admin/payments",
      icon: CreditCard,
      tone: "destructive" as const,
      note: "Reconcile or refund without re-charging.",
    },
    {
      label: "Technical publishing errors",
      count: 0,
      href: "/admin/payments",
      icon: FileWarning,
      tone: "success" as const,
      note: "No publishing failures. Support is alerted automatically.",
    },
    {
      label: "CV identity conflicts",
      count: openConflicts.length,
      href: "/admin/candidates",
      icon: Users,
      tone: "warning" as const,
      note: "Preserve identity and record change history.",
    },
    {
      label: "Open support tickets",
      count: openTickets.length,
      href: "/admin/support",
      icon: LifeBuoy,
      tone: "info" as const,
      note: "Assign, respond and record resolutions.",
    },
  ];

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Daily operations"
        description="Tasks needing attention across verification, moderation, payments, data quality and support."
        meta={
          <Badge tone="warning" className="w-fit">
            <ShieldCheck className="mr-1 h-3 w-3" /> Two-step verified · Super Admin
          </Badge>
        }
      />

      <MetricBand>
        {[
          { label: "Live jobs", value: liveJobs.length, icon: Briefcase, note: `${store.jobs.filter((j) => j.publicationState === "Draft").length} drafts` },
          { label: "Employers", value: store.companies.length, icon: ShieldCheck, note: `${store.companies.filter((c) => c.verified).length} verified` },
          { label: "Candidates", value: store.candidates.length, icon: Users, note: `${store.applications.length} applications` },
          { label: "Paid volume", value: money(paidTotal, store.country), icon: Wallet, note: `${store.invoices.filter((i) => i.status === "Paid").length} paid invoices` },
        ].map((stat) => (
          <Metric key={stat.label} {...stat} />
        ))}
      </MetricBand>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-3">
          <div>
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 text-warning" /> Action queues
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {queues.map((queue) => (
                <Link key={queue.label} href={queue.href}>
                  <Card className="h-full p-3.5 transition hover:border-primary/50">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                          queue.tone === "destructive"
                            ? "bg-destructive-soft text-destructive"
                            : queue.tone === "warning"
                              ? "bg-warning-soft text-warning"
                              : queue.tone === "success"
                                ? "bg-success-soft text-success"
                                : "bg-info-soft text-info"
                        }`}
                      >
                        <queue.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-semibold leading-snug">{queue.label}</p>
                          <span
                            className={`tnum text-[16px] font-semibold ${
                              queue.count > 0 && queue.tone === "destructive" ? "text-destructive" : ""
                            }`}
                          >
                            {queue.count}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{queue.note}</p>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent audit activity</CardTitle>
              <Link href="/admin/audit" className="text-[11px] font-medium text-primary hover:underline">
                Full audit log
              </Link>
            </CardHeader>
            <div className="divide-y divide-border">
              {store.audit.slice(0, 6).map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-muted/30">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium leading-snug">{entry.action}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {entry.target} · {entry.detail}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-muted-foreground">{entry.actor}</p>
                    <p className="tnum font-mono text-[10px] text-muted-foreground/70">{formatDateTime(entry.at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-primary" /> System health
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Publishing</span>
                <Badge tone="success"><CheckCircle2 className="mr-1 h-2.5 w-2.5" /> Operational</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Payments</span>
                <Badge tone={failedPayments.length ? "warning" : "success"}>
                  {failedPayments.length ? `${failedPayments.length} issue(s)` : "Operational"}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Matching engine</span>
                <Badge tone="success">Explainable</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Applications reviewed</span>
                <span className="font-semibold">{reviewedApplications}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Phase</span>
                <Badge tone="primary">Phase {store.phase}{store.phase === 2 ? " · ATS" : ""}</Badge>
              </div>
              <Link href="/admin/matching" className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                Inspect matching quality <ArrowRight className="h-2.5 w-2.5" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Verification snapshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {incompleteCompanies.map((c) => (
                <Link key={c.id} href="/admin/verification" className="flex items-center gap-2 rounded p-1 hover:bg-muted">
                  <span className="flex h-7 w-7 items-center justify-center rounded text-[11px] font-bold text-white" style={{ backgroundColor: c.logoColor }}>
                    {c.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium">{c.name}</p>
                    <p className="text-[11px] text-muted-foreground">{c.missingDetails.length} item(s) missing</p>
                  </div>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                </Link>
              ))}
              {incompleteCompanies.length === 0 && <p className="text-[11px] text-muted-foreground">No companies awaiting details.</p>}
            </CardContent>
          </Card>

          <Card className="border-warning/30 bg-warning-soft/20">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                <AlertCircle className="h-3 w-3 text-warning" /> Access boundary reminder
              </p>
              Support staff cannot browse all CVs or conversations by default. Admin permissions are role-based and every sensitive
              action is written to the audit log.
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
