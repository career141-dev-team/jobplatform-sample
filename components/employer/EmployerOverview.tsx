"use client";

import Link from "next/link";
import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  Inbox,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company } from "@/types";
import { formatDate, formatDateTime, money, stageColor, timeAgo } from "@/lib/utils";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LinkButton,
  Metric,
  MetricBand,
  PageHeader,
} from "@/components/shared/ui";
import { PaymentBadge, PublicationBadge } from "@/components/shared/JobBits";

export function EmployerOverview({ company }: { company: Company }) {
  const store = usePlatformStore();
  const jobs = store.jobs.filter((j) => j.companyId === company.id);
  const applications = store.applications.filter((a) => a.companyId === company.id);
  const unreadMessages = store.conversations
    .filter((c) => c.companyId === company.id)
    .flatMap((c) => c.messages.filter((m) => m.sender === "candidate" && !m.read)).length;
  const failedInvoice = store.invoices.find((i) => i.companyId === company.id && i.status === "Failed");
  const pendingInvoice = store.invoices.find((i) => i.companyId === company.id && i.status === "Pending");
  const live = jobs.filter((j) => j.publicationState === "Live");
  const drafts = jobs.filter((j) => j.publicationState === "Draft");
  const paused = jobs.filter((j) => j.publicationState === "Paused");
  const recentApplications = [...applications]
    .sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt))
    .slice(0, 5);
  const topJobs = [...live]
    .map((j) => ({
      job: j,
      apps: applications.filter((a) => a.jobId === j.id).length,
    }))
    .sort((a, b) => b.apps - a.apps)
    .slice(0, 4);
  const hired = applications.filter((a) => a.stage === "Hired").length;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title={company.name}
        description={`${company.industry} · Credits expire ${formatDate(company.credits.expiresAt)}`}
        meta={
          company.verified ? (
            <Badge tone="info">Verified employer</Badge>
          ) : (
            <Badge tone="warning">Verification {company.verificationStatus.toLowerCase()}</Badge>
          )
        }
        actions={
          <>
            <LinkButton href="/employer/jobs/new" size="md">
              <Plus className="h-4 w-4" /> Post a vacancy
            </LinkButton>
            <LinkButton href="/employer/search" size="md" variant="outline">
              <Search className="h-4 w-4" /> Find candidates
            </LinkButton>
          </>
        }
      />

      {!company.kycComplete && (
        <div className="flex flex-col gap-2 rounded-md border border-warning/30 bg-warning-soft/60 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <AlertCircle className="h-4 w-4 shrink-0 text-warning" />
          <div className="flex-1 text-xs leading-relaxed">
            <span className="font-semibold">Company details incomplete.</span>{" "}
            <span className="text-muted-foreground">
              {company.missingDetails.join(", ")}. Verification does not block paid postings, but the badge stays hidden.
            </span>
          </div>
          <Link href="/employer/company" className="rounded-md bg-warning px-2 py-1 text-[11px] font-semibold text-white">
            Complete details
          </Link>
        </div>
      )}

      {(failedInvoice || pendingInvoice) && (
        <div className="flex flex-col gap-2 rounded-md border border-destructive/25 bg-destructive-soft/40 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <CreditCard className="h-4 w-4 shrink-0 text-destructive" />
          <div className="flex-1 text-xs leading-relaxed">
            <span className="font-semibold">
              {failedInvoice ? "A payment failed — the job stayed as a draft." : "A checkout is awaiting payment."}
            </span>{" "}
            <span className="text-muted-foreground">
              {failedInvoice
                ? `${failedInvoice.failureReason} Your job fields are saved; retry without re-entering them.`
                : `Invoice ${pendingInvoice?.number} is pending.`}
            </span>
          </div>
          <Link href="/employer/billing" className="rounded-md bg-destructive px-2 py-1 text-[11px] font-semibold text-white">
            Open billing
          </Link>
        </div>
      )}

      <MetricBand>
        {[
          { label: "Live vacancies", value: live.length, note: `${drafts.length} draft · ${paused.length} paused`, icon: Briefcase, href: "/employer/jobs" },
          { label: "Applications", value: applications.length, note: `${applications.filter((a) => a.stage === "Application Received").length} awaiting review`, icon: Inbox, href: "/employer/applications" },
          { label: "Unread messages", value: unreadMessages, note: unreadMessages ? "Candidates waiting" : "Inbox clear", icon: MessageSquare, href: "/employer/messages" },
          { label: "CV downloads left", value: company.credits.cvDownloads, note: `${company.credits.jobPosts} job credits · expires ${formatDate(company.credits.expiresAt)}`, icon: Wallet, href: "/employer/billing" },
        ].map((stat) => (
          <Metric key={stat.label} {...stat} />
        ))}
      </MetricBand>

      <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Vacancy performance</CardTitle>
              <Link href="/employer/jobs" className="text-[11px] font-medium text-primary hover:underline">
                Manage jobs
              </Link>
            </CardHeader>
            <div className="divide-y divide-border">
              {topJobs.map(({ job, apps }) => (
                <div key={job.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link href={`/employer/jobs/${job.id}`} className="truncate text-xs font-medium hover:text-primary">
                        {job.title}
                      </Link>
                      <PublicationBadge state={job.publicationState} />
                      <PaymentBadge state={job.paymentState} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {job.views} views · {apps} application{apps === 1 ? "" : "s"} · closes {formatDate(job.deadline)}
                    </p>
                  </div>
                  <Link
                    href={`/employer/applications?job=${job.id}`}
                    className="shrink-0 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted"
                  >
                    Review
                  </Link>
                </div>
              ))}
              {topJobs.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                  No live vacancies yet. Post one to start receiving applications.
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent applications</CardTitle>
              <Link href="/employer/applications" className="text-[11px] font-medium text-primary hover:underline">
                All applications
              </Link>
            </CardHeader>
            <div className="divide-y divide-border">
              {recentApplications.map((app) => {
                const candidate = store.candidates.find((c) => c.id === app.candidateId);
                const job = store.jobs.find((j) => j.id === app.jobId);
                return (
                  <Link
                    key={app.id}
                    href={`/employer/applications/${app.id}`}
                    className="flex items-center gap-2.5 px-4 py-2.5 transition hover:bg-muted/40"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[11px] font-semibold">
                      {candidate?.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{candidate?.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {job?.title} · {timeAgo(app.submittedAt)}
                      </p>
                    </div>
                    <Badge tone={(store.phase === 2 ? stageColor(app.stage) : "muted") as "info"}>
                      {store.phase === 2 ? app.stage : "New"}
                    </Badge>
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  </Link>
                );
              })}
              {recentApplications.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">No applications received yet.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Package allowance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-end justify-between">
                <span className="text-2xl font-semibold">{company.credits.cvDownloads}</span>
                <span className="text-[11px] text-muted-foreground">CV downloads left</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-lg font-semibold">{company.credits.jobPosts}</span>
                <span className="text-[11px] text-muted-foreground">job credits</span>
              </div>
              <p className="rounded-md bg-muted/50 p-2 text-[11px] leading-relaxed text-muted-foreground">
                Expires {formatDate(company.credits.expiresAt)}. Downloading a CV consumes one credit and notifies the candidate once.
              </p>
              <LinkButton href="/employer/billing" size="sm" variant="outline" className="w-full">
                <CreditCard className="h-3 w-3" /> Buy more credits
              </LinkButton>
            </CardContent>
          </Card>

          {store.phase === 2 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> ATS snapshot
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">In pipeline</span>
                  <span className="font-semibold">
                    {applications.filter((a) => !["Rejected", "Withdrawn", "Hired"].includes(a.stage)).length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Shortlisted</span>
                  <span className="font-semibold">{applications.filter((a) => ["Shortlisted", "Interview", "Offer"].includes(a.stage)).length}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Hired</span>
                  <span className="font-semibold">{hired}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Avg. time to hire</span>
                  <span className="font-semibold">18 days</span>
                </div>
                <Link href="/employer/analytics" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                  Open reports <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-muted/30">
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> Phase 1 workspace
                </p>
                Publish, review applications with explainable matching, search candidates and manage billing. Pipeline stages and
                interview scheduling unlock in Phase 2 — toggle it in the demo bar.
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <p className="text-xs font-semibold">Hiring health</p>
              </div>
              <div className="mt-2 space-y-1.5 text-[11px] text-muted-foreground">
                <p className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-success" /> {jobs.filter((j) => j.paymentState === "Paid").length} paid postings
                </p>
                <p className="flex items-center gap-1">
                  <FileText className="h-3 w-3 text-info" /> {store.invoices.filter((i) => i.companyId === company.id).length} invoices on file
                </p>
                <p className="flex items-center gap-1">
                  <Wallet className="h-3 w-3 text-warning" /> Spent {money(store.invoices.filter((i) => i.companyId === company.id && i.status === "Paid").reduce((sum, i) => sum + i.total, 0), store.country)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
