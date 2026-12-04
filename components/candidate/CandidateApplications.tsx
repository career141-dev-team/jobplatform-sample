"use client";

import Link from "next/link";
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Application, Candidate } from "@/types";
import { matchApplication } from "@/lib/matching";
import { formatDate, formatDateTime, stageColor, timeAgo } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Drawer,
  EmptyState,
  InfoRow,
  LinkButton,
  Tabs,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { MatchSummary, MatchTable } from "@/components/shared/JobBits";

export function CandidateApplications({ candidate, applicationId }: { candidate: Candidate; applicationId?: string }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const applications = store.applications
    .filter((a) => a.candidateId === candidate.id)
    .sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));

  if (applicationId) {
    const application = applications.find((a) => a.id === applicationId);
    if (!application) {
      return (
        <div className="px-4 py-16">
          <EmptyState
            icon={FileText}
            title="Application not found"
            description="This application may belong to another account."
            action={<LinkButton href="/candidate/applications">Back to applications</LinkButton>}
          />
        </div>
      );
    }
    return <ApplicationDetail application={application} candidate={candidate} />;
  }

  const [snapshotId, setSnapshotId] = React.useState<string | null>(null);
  const snapshotApp = applications.find((a) => a.id === snapshotId);
  const snapshotJob = snapshotApp ? store.jobs.find((j) => j.id === snapshotApp.jobId) : null;
  const snapshotCompany = snapshotApp ? store.companies.find((c) => c.id === snapshotApp.companyId) : null;

  return (
    <div className="px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">My applications</h1>
          <p className="mt-1 max-w-[62ch] text-[12px] leading-relaxed text-muted-foreground">
            Every application keeps an immutable snapshot of what the employer received, with a timestamped record of their activity.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="tnum font-semibold text-foreground">{applications.length}</span> total
          <span aria-hidden className="text-border">·</span>
          <span className="tnum">{applications.filter((a) => a.cvViewed).length}</span> viewed
        </div>
      </div>

      <div className="grid gap-3">
        {applications.map((app) => {
          const job = store.jobs.find((j) => j.id === app.jobId);
          const company = store.companies.find((c) => c.id === app.companyId);
          const lastActivity = app.activity[app.activity.length - 1];
          const unread = store.conversations
            .filter((c) => c.jobId === app.jobId && c.candidateId === candidate.id)
            .flatMap((c) => c.messages.filter((m) => m.sender === "employer" && !m.read)).length;
          const contacted = store.conversations.some(
            (c) => c.jobId === app.jobId && c.candidateId === candidate.id && c.messages.some((m) => m.sender === "employer"),
          );
          const decided = ["Shortlisted", "Interview", "Decision", "Offer", "Hired", "Rejected", "Withdrawn"].includes(app.stage);
          const milestones = [
            { label: "Submitted", done: true, icon: Check },
            { label: "CV viewed", done: app.cvViewed, icon: Eye },
            { label: "CV downloaded", done: app.cvDownloaded, icon: Download },
            { label: "Employer message", done: contacted, icon: MessageSquare },
            { label: store.phase === 2 ? app.stage : "Decision", done: decided, icon: CheckCircle2 },
          ];
          return (
            <Card key={app.id} className="overflow-hidden transition hover:border-muted-foreground/30">
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ring-1 ring-inset ring-black/10"
                  style={{ backgroundColor: company?.logoColor }}
                >
                  {company?.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/candidate/applications/${app.id}`} className="text-[14px] font-semibold tracking-[-0.01em] hover:underline">
                      {job?.title}
                    </Link>
                    <Badge tone={(store.phase === 2 ? stageColor(app.stage) : "info") as "info"} dot>
                      {store.phase === 2 ? app.stage : "In review"}
                    </Badge>
                    {unread > 0 && (
                      <Badge tone="primary">
                        {unread} new message{unread === 1 ? "" : "s"}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground/75">{company?.name}</span>
                    <span aria-hidden className="text-border">·</span>
                    <span>{job?.location.city ?? "—"}</span>
                    <span aria-hidden className="text-border">·</span>
                    <span className="tnum">Applied {formatDate(app.submittedAt)}</span>
                  </p>

                  <div className="mt-3.5 flex items-start gap-0 overflow-x-auto pb-1">
                    {milestones.map((m, i) => (
                      <React.Fragment key={m.label}>
                        <div className="flex w-[86px] shrink-0 flex-col items-start sm:w-auto sm:flex-1">
                          <div className="flex w-full items-center">
                            <span
                              className={cnM(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                                m.done
                                  ? "border-accent/30 bg-accent/10 text-accent"
                                  : "border-border bg-card text-muted-foreground/50",
                              )}
                            >
                              <m.icon className="h-2.5 w-2.5" />
                            </span>
                            {i < milestones.length - 1 && (
                              <span className={cnM("mx-1 h-px flex-1", m.done ? "bg-accent/35" : "bg-border")} />
                            )}
                          </div>
                          <span
                            className={cnM(
                              "mt-1.5 truncate pr-2 text-[10px] leading-tight",
                              m.done ? "font-medium text-foreground" : "text-muted-foreground/70",
                            )}
                          >
                            {m.label}
                          </span>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  <div className="text-left sm:text-right">
                    <p className="text-[10px] font-medium text-foreground/80">{lastActivity?.label}</p>
                    <p className="flex items-center gap-1 text-[10px] tabular-nums text-muted-foreground sm:justify-end">
                      <Clock className="h-2.5 w-2.5" /> {lastActivity ? formatDateTime(lastActivity.at) : "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSnapshotId(app.id)}
                      className={buttonClass("ghost", "sm", "h-7 px-2 text-[11px]")}
                    >
                      <Lock className="h-3 w-3" /> Snapshot
                    </button>
                    <Link href={`/candidate/applications/${app.id}`} className={buttonClass("outline", "sm", "h-7")}>
                      Open <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        {applications.length === 0 && (
          <Card>
            <EmptyState
              icon={FileText}
              title="No applications yet"
              description="When you apply, an immutable snapshot of your CV and answers is saved here."
              action={<LinkButton href="/candidate/jobs" size="sm">Find a role</LinkButton>}
            />
          </Card>
        )}
      </div>

      <Drawer
        open={Boolean(snapshotApp)}
        onClose={() => setSnapshotId(null)}
        title="Submitted snapshot"
        description={snapshotJob?.title}
        footer={
          snapshotApp ? (
            <Link href={`/candidate/applications/${snapshotApp.id}`} className={buttonClass("primary", "md", "w-full")}>
              Open full application
            </Link>
          ) : null
        }
      >
        {snapshotApp && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-success/25 bg-success-soft/40 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <div>
                <p className="text-[12px] font-semibold">Immutable · {formatDateTime(snapshotApp.snapshot.submittedAt)}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  This is exactly what {snapshotCompany?.name} received. Later profile edits do not change it.
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                <FileText className="h-3.5 w-3.5" /> {snapshotApp.snapshot.cvFileName}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{snapshotApp.snapshot.cvLabel}</p>
              <p className="mt-2 text-[12px] font-medium">{snapshotApp.snapshot.cv.headline}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{snapshotApp.snapshot.cv.summary}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {snapshotApp.snapshot.cv.skills.slice(0, 8).map((s) => (
                  <span key={s} className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="micro-label mb-1.5">Screening answers</p>
              {snapshotApp.snapshot.answers.length ? (
                <div className="space-y-2">
                  {snapshotApp.snapshot.answers.map((a) => (
                    <div key={a.questionId} className="rounded-lg border border-border p-2.5">
                      <p className="text-[11px] font-medium">
                        {a.question} {a.required && <span className="text-destructive">*</span>}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{a.answer || "No answer provided"}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">CV-only application — no screening questions.</p>
              )}
            </div>
            <div>
              <p className="micro-label mb-1.5">Contact shared</p>
              <div className="rounded-lg border border-border">
                <InfoRowMini label="Name" value={snapshotApp.snapshot.contact.name} />
                <InfoRowMini label="Email" value={snapshotApp.snapshot.contact.email} />
                <InfoRowMini label="Phone" value={snapshotApp.snapshot.contact.phone} />
                <InfoRowMini label="Source" value={snapshotApp.source} />
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

function cnM(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function InfoRowMini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/60 px-3 py-2 text-[11px] last:border-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function ApplicationDetail({ application, candidate }: { application: Application; candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const job = store.jobs.find((j) => j.id === application.jobId);
  const company = store.companies.find((c) => c.id === application.companyId);
  const [tab, setTab] = React.useState("snapshot");
  const [withdrawOpen, setWithdrawOpen] = React.useState(false);
  const match = job
    ? matchApplication(job, {
        skills: application.snapshot.cv.skills,
        yearsExperience: application.snapshot.cv.yearsExperience,
        education: application.snapshot.cv.education,
      })
    : null;
  const conversation = store.conversations.find((c) => c.jobId === application.jobId && c.candidateId === candidate.id);
  const canWithdraw = !["Hired", "Rejected", "Withdrawn"].includes(application.stage) && !application.withdrawn;

  if (!job || !company) return null;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <Link href="/candidate/applications" className="mb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All applications
      </Link>

      <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
          style={{ backgroundColor: company.logoColor }}
        >
          {company.initials}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold tracking-tight">{job.title}</h1>
          <p className="text-xs text-muted-foreground">
            {company.name} · {job.location.city} · submitted {formatDateTime(application.submittedAt)}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone={(store.phase === 2 ? stageColor(application.stage) : "info") as "info"}>
              {store.phase === 2 ? application.stage : "Application submitted"}
            </Badge>
            {application.cvViewed && <Badge tone="muted">CV viewed</Badge>}
            {application.cvDownloaded && <Badge tone="muted">CV downloaded</Badge>}
            {application.withdrawn && <Badge tone="destructive">Withdrawn</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/candidate/messages`} className={buttonClass("outline", "sm")}>
            <MessageSquare className="h-3.5 w-3.5" /> Message employer
          </Link>
          {canWithdraw && (
            <Button variant="ghost" size="sm" onClick={() => setWithdrawOpen(true)}>
              Withdraw
            </Button>
          )}
        </div>
      </div>

      <Tabs
        tabs={[
          { id: "snapshot", label: "Submitted snapshot" },
          { id: "activity", label: "Activity", count: application.activity.length },
          { id: "match", label: "How I match" },
          { id: "messages", label: "Conversation", count: conversation?.messages.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "snapshot" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-success" /> Immutable application snapshot
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                This is exactly what the employer received. Later profile edits do not change it.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <FileText className="h-3.5 w-3.5" /> {application.snapshot.cvFileName}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {application.snapshot.cvLabel} · submitted {formatDateTime(application.snapshot.submittedAt)}
                </p>
                <div className="mt-2 space-y-1.5 text-xs">
                  <p className="font-medium">{application.snapshot.cv.headline}</p>
                  <p className="leading-relaxed text-muted-foreground">{application.snapshot.cv.summary}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {application.snapshot.cv.skills.map((s) => (
                      <Badge key={s} tone="muted">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold">Screening answers</p>
                {application.snapshot.answers.length ? (
                  <div className="space-y-2">
                    {application.snapshot.answers.map((a) => (
                      <div key={a.questionId} className="rounded-md border border-border p-2.5">
                        <p className="text-xs font-medium">
                          {a.question} {a.required && <span className="text-destructive">*</span>}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{a.answer || "No answer provided"}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">CV-only application — no screening questions.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle>Contact shared</CardTitle>
              </CardHeader>
              <CardContent className="space-y-0">
                <InfoRow label="Name" value={application.snapshot.contact.name} />
                <InfoRow label="Email" value={application.snapshot.contact.email} />
                <InfoRow label="Phone" value={application.snapshot.contact.phone} />
                <InfoRow label="Source" value={application.source} />
                <InfoRow label="Vacancy closes" value={formatDate(job.deadline)} />
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
                <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                  <Eye className="h-3 w-3" /> About activity alerts
                </p>
                A CV view or download shows recruiter activity. It does not mean you were shortlisted or selected. First views and
                downloads notify you once.
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card>
            <CardHeader>
              <CardTitle>Application timeline</CardTitle>
              <p className="text-xs text-muted-foreground">Every employer action with an exact timestamp.</p>
            </CardHeader>
            <CardContent>
              <div className="relative space-y-0">
                {[...application.activity].reverse().map((activity, index) => (
                  <div key={activity.id} className="flex gap-3 pb-4 last:pb-0">
                    <div className="flex flex-col items-center">
                      <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-soft text-primary">
                        {activity.type === "cv-view" ? (
                          <Eye className="h-2.5 w-2.5" />
                        ) : activity.type === "cv-download" ? (
                          <Download className="h-2.5 w-2.5" />
                        ) : activity.type === "message" ? (
                          <MessageSquare className="h-2.5 w-2.5" />
                        ) : activity.type === "closed" ? (
                          <XCircle className="h-2.5 w-2.5" />
                        ) : (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        )}
                      </span>
                      {index < application.activity.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
                    </div>
                    <div>
                      <p className="text-xs font-medium">{activity.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(activity.at)}
                        {activity.actor && ` · ${activity.actor}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle>Notifications sent</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {["Application submitted", "First CV view", "First CV download", "New employer message", "Vacancy closed"].map((label) => {
                  const sent = store.notifications.find(
                    (n) => n.audience === "candidate" && n.recipientId === candidate.id && n.title.toLowerCase().includes(label.toLowerCase().replace("first ", "")),
                  );
                  return (
                    <div key={label} className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 text-[11px] last:border-0">
                      <span className="text-muted-foreground">{label}</span>
                      {sent ? <Badge tone="success">Sent</Badge> : <Badge tone="muted">Not yet</Badge>}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Employer updates</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">
                {application.stage === "Application Received"
                  ? "Your application is with the recruiter. You will be notified when your CV is first viewed or downloaded."
                  : `Current stage: ${application.stage}. You will receive an update for every change.`}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "match" && match && (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> How you matched at submission
              </CardTitle>
              <p className="text-xs text-muted-foreground">Based on the submitted CV snapshot, not your current profile.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <MatchSummary result={match} />
              <MatchTable rows={match.rows} title="Requirement evidence" compact />
            </CardContent>
          </Card>
          <Card className="bg-muted/30">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 font-semibold text-foreground">Evidence, not a black box</p>
              Each row links to a CV, profile or answer source. If something is wrong, update your profile — future applications use
              the corrected data, while this snapshot stays untouched.
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "messages" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Conversation with {company.name}</CardTitle>
            <Link href="/candidate/messages" className={buttonClass("outline", "sm")}>
              Open messages
            </Link>
          </CardHeader>
          <CardContent>
            {conversation ? (
              <div className="space-y-2">
                {conversation.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-lg border px-3 py-2 text-xs ${
                      m.sender === "candidate" ? "ml-auto border-primary/20 bg-primary-soft" : "border-border bg-muted/40"
                    }`}
                  >
                    <p className="text-[11px] font-semibold">{m.authorName}</p>
                    <p className="mt-0.5 leading-relaxed">{m.body}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(m.at)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No conversation yet. The employer can message you about this application.</p>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onConfirm={() => {
          const result = store.withdrawApplication(application.id);
          toast(result.message, result.ok ? "success" : "error");
        }}
        title="Withdraw this application?"
        description="The employer will be notified and this application will close. You cannot undo the withdrawal."
        confirmLabel="Withdraw application"
        destructive
      />
    </div>
  );
}
