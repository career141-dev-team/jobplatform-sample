"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Filter,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  StickyNote,
  ThumbsDown,
  ThumbsUp,
  UserRound,
  X,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Application, Company, PipelineStage, TeamMember } from "@/types";
import { matchApplication } from "@/lib/matching";
import { cn, formatDate, formatDateTime, stageColor, timeAgo } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Drawer,
  EmptyState,
  Field,
  Input,
  LinkButton,
  Progress,
  Select,
  Tabs,
  Textarea,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { MatchSummary, MatchTable } from "@/components/shared/JobBits";

const STAGES: PipelineStage[] = [
  "Application Received",
  "Screening",
  "Shortlisted",
  "Interview",
  "Decision",
  "Offer",
  "Hired",
  "Rejected",
  "Withdrawn",
  "On Hold",
];

export function EmployerApplications({
  company,
  applicationId,
  permissions,
}: {
  company: Company;
  applicationId?: string;
  permissions: TeamMember["permissions"];
}) {
  const store = usePlatformStore();
  const applications = store.applications
    .filter((a) => a.companyId === company.id)
    .sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
  const jobs = store.jobs.filter((j) => j.companyId === company.id);
  const [jobFilter, setJobFilter] = React.useState("all");
  const [stageFilter, setStageFilter] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [minScore, setMinScore] = React.useState(0);
  const [cvOnly, setCvOnly] = React.useState(false);
  const [sort, setSort] = React.useState("newest");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(applicationId ?? applications[0]?.id ?? null);
  const [mobileDetail, setMobileDetail] = React.useState(Boolean(applicationId));

  React.useEffect(() => {
    if (applicationId) {
      setSelectedId(applicationId);
      setMobileDetail(true);
      return;
    }
    const fromUrl = new URLSearchParams(window.location.search).get("job");
    if (fromUrl && jobs.some((j) => j.id === fromUrl)) setJobFilter(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  const scored = applications.map((app) => {
    const job = store.jobs.find((j) => j.id === app.jobId);
    const match = job
      ? matchApplication(job, {
          skills: app.snapshot.cv.skills,
          yearsExperience: app.snapshot.cv.yearsExperience,
          education: app.snapshot.cv.education,
        })
      : null;
    return { app, job, match };
  });

  const filtered = scored
    .filter(({ app, match }) => {
      if (jobFilter !== "all" && app.jobId !== jobFilter) return false;
      if (stageFilter !== "all" && app.stage !== stageFilter) return false;
      if (cvOnly && !app.cvViewed) return false;
      if (minScore > 0 && (match?.score ?? 0) < minScore) return false;
      if (search) {
        const candidate = store.candidates.find((c) => c.id === app.candidateId);
        const haystack = `${candidate?.name} ${candidate?.headline} ${app.snapshot.cv.skills.join(" ")}`.toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === "match") return (b.match?.score ?? 0) - (a.match?.score ?? 0);
      if (sort === "oldest") return +new Date(a.app.submittedAt) - +new Date(b.app.submittedAt);
      return +new Date(b.app.submittedAt) - +new Date(a.app.submittedAt);
    });

  const selected = applications.find((a) => a.id === selectedId) ?? filtered[0]?.app ?? null;
  const selectedJob = selected ? store.jobs.find((j) => j.id === selected.jobId) : null;
  const selectedCandidate = selected ? store.candidates.find((c) => c.id === selected.candidateId) : null;

  const filterPanel = (
    <div className="space-y-3">
      <Field label="Job">
        <Select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)}>
          <option value="all">All vacancies ({applications.length})</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title} ({applications.filter((a) => a.jobId === j.id).length})
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Stage">
        <Select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="all">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Candidate name or skill">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search applicants" className="h-8 text-xs" />
      </Field>
      <Field label={`Minimum match: ${minScore}%`}>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={minScore}
          onChange={(e) => setMinScore(Number(e.target.value))}
          className="w-full accent-[hsl(var(--primary))]"
        />
      </Field>
      <Checkbox checked={cvOnly} onChange={(e) => setCvOnly(e.target.checked)} label="CV opened only" />
      <Field label="Sort">
        <Select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="match">Highest match</option>
        </Select>
      </Field>
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => {
          setJobFilter("all");
          setStageFilter("all");
          setSearch("");
          setMinScore(0);
          setCvOnly(false);
        }}
      >
        Reset filters
      </Button>
    </div>
  );

  if (!permissions.viewCVs) {
    return (
      <div className="px-4 py-16">
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title="CV access is not enabled for your team role"
            description="Ask the company account owner to grant CV viewing permission in Settings. Permissions cover posting, CV access, messaging and billing."
            action={<LinkButton href="/employer/settings" size="sm">Open team settings</LinkButton>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">Applications</h1>
          <p className="mt-1 max-w-[64ch] text-[12px] leading-relaxed text-muted-foreground">
            {applications.length} application{applications.length === 1 ? "" : "s"} across {jobs.length} vacancies. Every
            qualification is paired with the candidate's evidence — no black-box scores.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="tnum hidden items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[11px] text-muted-foreground sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> CV downloads left: {company.credits.cvDownloads}
          </span>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[200px_300px_minmax(0,1fr)] xl:grid-cols-[220px_320px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <Card className="p-3.5">
            <p className="micro-label mb-2.5 flex items-center gap-1.5">
              <Filter className="h-3 w-3" /> Facets
            </p>
            {filterPanel}
          </Card>
        </aside>

        <div className="min-w-0">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
              <p className="text-[11px] font-semibold">
                Applicants <span className="tnum text-muted-foreground">({filtered.length})</span>
              </p>
              <span className="max-w-[130px] truncate rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {selectedJob?.title ?? "All roles"}
              </span>
            </div>
            <div className="max-h-[calc(100vh-230px)] overflow-y-auto">
              {filtered.map(({ app, match }) => {
                const candidate = store.candidates.find((c) => c.id === app.candidateId);
                const job = store.jobs.find((j) => j.id === app.jobId);
                const active = selected?.id === app.id;
                const required = match?.rows.filter((r) => r.type === "Required") ?? [];
                const preferred = match?.rows.filter((r) => r.type === "Preferred") ?? [];
                const reqMet = required.filter((r) => r.status === "Meets").length;
                const prefMet = preferred.filter((r) => r.status === "Meets").length;
                const fitPct = match?.score ?? 0;
                return (
                  <button
                    key={app.id}
                    onClick={() => {
                      setSelectedId(app.id);
                      setMobileDetail(true);
                    }}
                    className={cn(
                      "relative block w-full border-b border-border/60 px-3 py-3 text-left transition last:border-0 hover:bg-muted/40",
                      active && "bg-muted/40",
                    )}
                  >
                    {active && <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent" />}
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground/80 ring-1 ring-inset ring-border">
                        {candidate?.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="truncate text-[12px] font-semibold">{candidate?.name}</p>
                          <span className="tnum shrink-0 text-[10px] font-semibold text-foreground/70">{fitPct}%</span>
                        </div>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {candidate?.yearsExperience} yrs · {candidate?.headline ?? job?.title}
                        </p>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn("h-full rounded-full", fitPct >= 70 ? "bg-accent" : fitPct >= 45 ? "bg-warning" : "bg-muted-foreground/40")}
                            style={{ width: `${Math.max(4, fitPct)}%` }}
                          />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-muted-foreground">
                          <span className={cn("tnum", reqMet === required.length && "text-accent")}>
                            {reqMet}/{required.length} required
                          </span>
                          <span aria-hidden className="text-border">·</span>
                          <span className="tnum">
                            {prefMet}/{preferred.length} preferred
                          </span>
                          {!app.cvViewed && <span className="h-1.5 w-1.5 rounded-full bg-warning" title="CV not opened" />}
                          <span className="ml-auto">{timeAgo(app.submittedAt)}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <EmptyState icon={Search} title="No applicants match" description="Clear a filter or search another skill." />
              )}
            </div>
          </Card>
        </div>

        <div className="hidden min-w-0 lg:block">
          {selected && selectedJob && selectedCandidate ? (
            <ApplicationDetail
              application={selected}
              jobId={selectedJob.id}
              company={company}
              permissions={permissions}
            />
          ) : (
            <Card>
              <EmptyState icon={UserRound} title="Select an applicant" description="Choose someone from the list to review their profile, CV snapshot and matching evidence." />
            </Card>
          )}
        </div>
      </div>

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter applicants" side="left">
        {filterPanel}
      </Drawer>

      <Drawer
        open={Boolean(mobileDetail && selected)}
        onClose={() => setMobileDetail(false)}
        title={selectedCandidate?.name ?? "Applicant"}
        description={selectedJob?.title}
      >
        {selected && selectedJob && selectedCandidate && (
          <ApplicationDetail application={selected} jobId={selectedJob.id} company={company} permissions={permissions} compact />
        )}
      </Drawer>
    </div>
  );
}

function ApplicationDetail({
  application,
  jobId,
  company,
  permissions,
  compact,
}: {
  application: Application;
  jobId: string;
  company: Company;
  permissions: TeamMember["permissions"];
  compact?: boolean;
}) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const job = store.jobs.find((j) => j.id === jobId);
  const candidate = store.candidates.find((c) => c.id === application.candidateId);
  const [tab, setTab] = React.useState("match");
  const [note, setNote] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [interview, setInterview] = React.useState({
    date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    time: "10:30",
    mode: "Video" as "Video" | "Phone" | "Onsite",
    location: "Google Meet",
  });

  if (!job || !candidate) return null;
  const match = matchApplication(job, {
    skills: application.snapshot.cv.skills,
    yearsExperience: application.snapshot.cv.yearsExperience,
    education: application.snapshot.cv.education,
  });
  const conversation = store.conversations.find((c) => c.jobId === jobId && c.candidateId === candidate.id);

  return (
    <Card className="overflow-hidden">
      <div className="sticky top-0 z-10 border-b border-border bg-card/95 p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-start gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-foreground/80 ring-1 ring-inset ring-border">
            {candidate.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[14px] font-semibold tracking-[-0.01em]">{candidate.name}</p>
              {application.cvViewed && <Badge tone="success" dot>CV opened</Badge>}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{candidate.headline}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted-foreground">
              <span className="tnum">{application.snapshot.cv.yearsExperience} yrs exp</span>
              <span aria-hidden className="text-border">·</span>
              <span>{candidate.city}</span>
              <span aria-hidden className="text-border">·</span>
              <span className="tnum">Applied {formatDateTime(application.submittedAt)}</span>
              <span aria-hidden className="text-border">·</span>
              <Badge tone={(store.phase === 2 ? stageColor(application.stage) : "info") as "info"}>
                {store.phase === 2 ? application.stage : "Application received"}
              </Badge>
            </div>
          </div>
          <div className="mt-1 flex w-full flex-wrap gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={!permissions.downloadCVs}
              onClick={() => {
                const result = store.recordCvActivity(application.id, "download", "Recruiter");
                toast(result.message, result.ok ? "success" : "error");
              }}
            >
              <Download className="h-3 w-3" /> CV
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!permissions.message}
              onClick={() => setTab("messages")}
            >
              <MessageSquare className="h-3 w-3" /> Message
            </Button>
            <Button
              size="sm"
              disabled={!permissions.viewCVs}
              onClick={() => {
                const result = store.recordCvActivity(application.id, "view", "Recruiter");
                toast(result.message, result.ok ? "success" : "error");
                setTab("cv");
              }}
            >
              <Eye className="h-3 w-3" /> Review CV
            </Button>
          </div>
        </div>
        {store.phase === 2 && !compact && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-2 py-1.5">
            <span className="micro-label">Pipeline</span>
            <Select
              value={application.stage}
              onChange={(e) => {
                store.setApplicationStage(application.id, e.target.value as PipelineStage);
                toast(`Stage updated to ${e.target.value}`, "success");
              }}
              className="h-7 w-[150px] text-[11px]"
              aria-label="Pipeline stage"
            >
              {STAGES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <span className="text-[10px] text-muted-foreground">Stage changes notify the candidate.</span>
          </div>
        )}
      </div>

      <Tabs
        tabs={[
          { id: "match", label: "Explainable match" },
          { id: "cv", label: "Submitted CV" },
          { id: "answers", label: "Screening answers", count: application.snapshot.answers.length },
          { id: "messages", label: "Messages" },
          ...(store.phase === 2 ? [{ id: "notes", label: "Notes" }, { id: "interview", label: "Interview" }] : []),
        ]}
        value={tab}
        onChange={setTab}
        className="px-2"
      />

      <div className={`scrollbar-thin overflow-y-auto p-3.5 ${compact ? "" : "max-h-[calc(100vh-360px)]"}`}>
        {tab === "match" && (
          <div className="space-y-2.5">
            <MatchSummary result={match} />
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold">
                <Sparkles className="h-3 w-3 text-primary" /> Explainable matching table
              </p>
              <MatchTable rows={match.rows} title="Requirement · Evidence · Result" compact />
            </div>
            <Alert tone="info" title="No automatic rejection">
              Required and preferred qualifications are separated. Screening points stay separate from CV relevance; every application
              is reviewed manually.
            </Alert>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-muted-foreground">Recruiter rating</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => store.rateApplication(application.id, n)} aria-label={`Rate ${n}`}>
                  <Star className={`h-3.5 w-3.5 ${(application.rating ?? 0) >= n ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
            {store.phase === 2 && company.phase2ClientApproval && (
              <button
                onClick={() => {
                  store.toggleClientApproval(application.id);
                  toast(application.clientApproved ? "Client approval withdrawn" : "Marked as client approved", "info");
                }}
                className={`flex w-full items-center gap-2 rounded-md border p-2 text-left text-[11px] ${
                  application.clientApproved ? "border-success/30 bg-success-soft/50" : "border-border"
                }`}
              >
                <CheckCircle2 className={`h-3.5 w-3.5 ${application.clientApproved ? "text-success" : "text-muted-foreground"}`} />
                Client approval {application.clientApproved ? "granted" : "pending"} — internal workflow only
              </button>
            )}
          </div>
        )}

        {tab === "cv" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold">{application.snapshot.cvFileName}</p>
              <Badge tone="muted">Snapshot · {formatDate(application.submittedAt)}</Badge>
            </div>
            <div className="rounded-md border border-border bg-muted/20 p-3 text-xs">
              <p className="font-semibold">{application.snapshot.cv.headline}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{application.snapshot.cv.summary}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {application.snapshot.cv.skills.map((s) => (
                  <Badge key={s} tone="muted">{s}</Badge>
                ))}
              </div>
              <div className="mt-2 space-y-1.5">
                {application.snapshot.cv.experience.map((exp) => (
                  <div key={exp.title + exp.company} className="border-l-2 border-primary/30 pl-2">
                    <p className="text-xs font-medium">{exp.title} · {exp.company}</p>
                    <p className="text-[11px] text-muted-foreground">{exp.period}</p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">{exp.description}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">Education: {application.snapshot.cv.education}</p>
            </div>
            <div className="flex gap-2 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {application.cvViewed ? "Viewed" : "Not viewed"}</span>
              <span className="flex items-center gap-1"><Download className="h-3 w-3" /> {application.cvDownloaded ? "Downloaded" : "Not downloaded"}</span>
            </div>
            <p className="rounded bg-muted/40 p-2 text-[11px] leading-relaxed text-muted-foreground">
              This is the exact CV submitted. Later edits by the candidate do not change this application. First view and download
              each notify the candidate once.
            </p>
          </div>
        )}

        {tab === "answers" && (
          <div className="space-y-2">
            {application.snapshot.answers.map((a) => (
              <div key={a.questionId} className="rounded-md border border-border p-2.5">
                <p className="text-[11px] font-medium">
                  {a.question} {a.required && <span className="text-destructive">*</span>}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{a.answer || "No answer provided"}</p>
              </div>
            ))}
            {application.snapshot.answers.length === 0 && (
              <p className="text-xs text-muted-foreground">CV-only application.</p>
            )}
            <div className="rounded-md border border-border p-2.5">
              <p className="text-[11px] font-semibold">Contact shared with your company</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{application.snapshot.contact.name}</p>
              <p className="text-[11px] text-muted-foreground">{application.snapshot.contact.email}</p>
              <p className="text-[11px] text-muted-foreground">{application.snapshot.contact.phone}</p>
            </div>
          </div>
        )}

        {tab === "messages" && (
          <div className="space-y-2">
            {!permissions.message ? (
              <Alert tone="warning">Your team role does not include messaging candidates.</Alert>
            ) : (
              <>
                <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
                  {conversation?.messages.map((m) => (
                    <div key={m.id} className={`rounded-md border p-2 text-[11px] ${m.sender === "employer" ? "ml-6 border-primary/20 bg-primary-soft/40" : "mr-6 border-border"}`}>
                      <p className="font-semibold">{m.authorName}</p>
                      <p className="mt-0.5 leading-relaxed text-muted-foreground">{m.body}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(m.at)}</p>
                    </div>
                  ))}
                  {!conversation && <p className="text-[11px] text-muted-foreground">No messages yet. Start the conversation below.</p>}
                </div>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Message ${candidate.name.split(" ")[0]} about this application…`}
                  rows={2}
                />
                <Button
                  size="sm"
                  onClick={() => {
                    const result = store.sendMessage({
                      jobId,
                      candidateId: candidate.id,
                      companyId: company.id,
                      from: "employer",
                      body: message,
                      authorName: "Recruiter",
                    });
                    if (!result.ok) {
                      toast(result.message, "error");
                      return;
                    }
                    setMessage("");
                    toast("Message sent. The candidate was notified.", "success");
                  }}
                >
                  <MessageSquare className="h-3 w-3" /> Send message
                </Button>
              </>
            )}
          </div>
        )}

        {tab === "notes" && (
          <div className="space-y-2">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note — never shown to the candidate." rows={2} />
            <Button
              size="sm"
              onClick={() => {
                store.addInternalNote(application.id, "You", note);
                setNote("");
                toast("Internal note saved", "success");
              }}
            >
              <StickyNote className="h-3 w-3" /> Add note
            </Button>
            <div className="space-y-1.5">
              {application.internalNotes.map((n) => (
                <div key={n.id} className="rounded border border-border bg-warning-soft/20 p-2">
                  <p className="text-[11px] font-semibold">{n.author} <span className="font-normal text-muted-foreground">· {formatDateTime(n.at)}</span></p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "interview" && (
          <div className="space-y-2">
            {application.interview ? (
              <div className="rounded-md border border-border p-2.5 text-xs">
                <p className="font-semibold">Interview {application.interview.status.toLowerCase()}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {application.interview.date} at {application.interview.time} · {application.interview.mode}
                </p>
                <p className="text-muted-foreground">{application.interview.location}</p>
                {application.interview.notes && <p className="mt-1 text-[11px] text-muted-foreground">{application.interview.notes}</p>}
                <Badge tone={application.interview.status === "Confirmed" ? "success" : "warning"} className="mt-1.5">
                  {application.interview.status}
                </Badge>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">No interview scheduled yet.</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Field label="Date">
                <Input type="date" value={interview.date} onChange={(e) => setInterview({ ...interview, date: e.target.value })} />
              </Field>
              <Field label="Time">
                <Input type="time" value={interview.time} onChange={(e) => setInterview({ ...interview, time: e.target.value })} />
              </Field>
              <Field label="Mode">
                <Select value={interview.mode} onChange={(e) => setInterview({ ...interview, mode: e.target.value as typeof interview.mode })}>
                  <option>Video</option>
                  <option>Phone</option>
                  <option>Onsite</option>
                </Select>
              </Field>
              <Field label="Location / link">
                <Input value={interview.location} onChange={(e) => setInterview({ ...interview, location: e.target.value })} />
              </Field>
            </div>
            <Button
              size="sm"
              onClick={() => {
                const result = store.scheduleInterview(application.id, interview);
                toast(result.message, result.ok ? "success" : "error");
              }}
            >
              <CalendarPlus className="h-3 w-3" /> Propose interview
            </Button>
            <p className="text-[11px] text-muted-foreground">Scheduling moves the application to Interview and notifies the candidate.</p>
          </div>
        )}
      </div>
    </Card>
  );
}
