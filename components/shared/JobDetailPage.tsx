"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Flag,
  Globe2,
  MapPin,
  Send,
  Share2,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { matchCandidateToJob } from "@/lib/matching";
import { cn, experienceLabel, formatDate, formatSalary, money, pluralize, timeAgo } from "@/lib/utils";
import type { Job, MatchRow } from "@/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  InfoRow,
  Input,
  LinkButton,
  Modal,
  Select,
  Tabs,
  Textarea,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { JobCard, MatchSummary, MatchTable, VerificationBadge, statusTone } from "@/components/shared/JobBits";
import { ApplyFlow, ApplySignInPrompt } from "@/components/shared/ApplyFlow";

export function JobDetailPage({ jobId, mode = "public" }: { jobId: string; mode?: "public" | "candidate" }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const router = useRouter();
  const job = store.jobs.find((j) => j.id === jobId);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);
  const company = store.companies.find((c) => c.id === job?.companyId);
  const [tab, setTab] = React.useState("overview");
  const [applyOpen, setApplyOpen] = React.useState(false);
  const [signInOpen, setSignInOpen] = React.useState(false);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState("Misleading salary");
  const [reportDetail, setReportDetail] = React.useState("");
  const [externalOpen, setExternalOpen] = React.useState(false);
  const viewed = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (job && viewed.current !== job.id) {
      viewed.current = job.id;
      store.bumpJobViews(job.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  if (!job || !company) {
    return (
      <div className="px-4 py-16">
        <EmptyState
          icon={Briefcase}
          title="Vacancy not found"
          description="This role may have been removed or the link is incorrect."
          action={<LinkButton href="/jobs">Browse all jobs</LinkButton>}
        />
      </div>
    );
  }

  const match = candidate ? matchCandidateToJob(job, candidate) : null;
  const saved = candidate?.savedJobIds.includes(job.id);
  const alreadyApplied = store.applications.find(
    (a) => a.jobId === job.id && a.candidateId === candidate?.id && !a.withdrawn,
  );
  const live = job.publicationState === "Live";
  const relatedJobs = store.jobs
    .filter((j) => j.id !== job.id && j.publicationState === "Live" && (j.jobFunction === job.jobFunction || j.companyId === job.companyId))
    .slice(0, 3);
  const isExternal = Boolean(job.externalApplyUrl);

  const startApply = () => {
    if (!live) {
      toast("This vacancy is closed and cannot accept applications.", "error");
      return;
    }
    if (isExternal) {
      setExternalOpen(true);
      return;
    }
    if (!candidate) {
      setSignInOpen(true);
      return;
    }
    if (alreadyApplied) {
      toast("You have already applied to this vacancy.", "info");
      return;
    }
    setApplyOpen(true);
  };

  const report = () => {
    if (!reportDetail.trim()) {
      toast("Add a short explanation so moderators can review it.", "error");
      return;
    }
    const result = store.reportJob(job.id, candidate?.id ?? "guest", reportReason, reportDetail.trim());
    setReportOpen(false);
    setReportDetail("");
    toast(result.message, result.ok ? "success" : "error");
  };

  const link = typeof window !== "undefined" ? `${window.location.origin}/jobs/${job.id}` : `/jobs/${job.id}`;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <button
        onClick={() => router.push(mode === "candidate" ? "/candidate/jobs" : "/jobs")}
        className="mb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> Back to {mode === "candidate" ? "job search" : "all jobs"}
      </button>

      {!live && (
        <div className="mb-3">
          <Alert tone="warning" title={`This vacancy is ${job.publicationState.toLowerCase()}`}>
            Applications are closed. The advert remains visible for reference only.
          </Alert>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Card className={cn("overflow-hidden", job.artwork && "border-t-4")} style={job.artwork ? { borderTopColor: job.artwork.accent } : undefined}>
            {job.artwork && (
              <div className={cn("relative bg-gradient-to-r px-5 py-4 text-white", job.artwork.gradient)}>
                <p className="text-[11px] font-semibold tracking-normal opacity-90">{job.campaignName}</p>
                <p className="mt-0.5 text-sm font-semibold">{job.artwork.tagline}</p>
                <p className="mt-0.5 text-[11px] opacity-80">Consolidated campaign · role-specific requirements and applicant lists</p>
              </div>
            )}
            <div className="p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
                  style={{ backgroundColor: company.logoColor }}
                >
                  {company.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <h1 className="text-lg font-semibold leading-tight tracking-tight sm:text-xl">{job.title}</h1>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <Link href={`/companies/${company.id}`} className="font-medium text-foreground hover:text-primary">
                      {company.name}
                    </Link>
                    <VerificationBadge companyId={company.id} />
                    <span>·</span>
                    <span>{job.industry}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="muted" className="gap-1">
                      <MapPin className="h-2.5 w-2.5" />
                      {job.location.islandWide ? "Island Wide" : `${job.location.city}, ${job.location.district}`}
                    </Badge>
                    <Badge tone="muted">{job.workArrangement}</Badge>
                    <Badge tone="muted">{job.employmentType}</Badge>
                    <Badge tone="muted" className="gap-1">
                      <Users className="h-2.5 w-2.5" /> {pluralize(job.headcount, "opening")}
                    </Badge>
                    {job.featured && <Badge tone="primary">Featured</Badge>}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border/70 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Wallet className="h-3.5 w-3.5 text-muted-foreground" /> {formatSalary(job, store.country)}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Briefcase className="h-3.5 w-3.5" /> {experienceLabel(job.experience.min, job.experience.max, job.experience.mode)}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" /> Closes {formatDate(job.deadline)}
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> Posted {timeAgo(job.publishedAt ?? job.createdAt)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={startApply} disabled={!live || Boolean(alreadyApplied)}>
                  {alreadyApplied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Applied
                    </>
                  ) : isExternal ? (
                    <>
                      <ExternalLink className="h-4 w-4" /> Apply on employer site
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Apply now
                    </>
                  )}
                </Button>
                {candidate && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      store.toggleSaveJob(candidate.id, job.id);
                      toast(saved ? "Removed from saved jobs" : "Job saved", "info");
                    }}
                  >
                    <Bookmark className={cn("h-4 w-4", saved && "fill-current text-primary")} /> {saved ? "Saved" : "Save"}
                  </Button>
                )}
                <Button variant="outline" onClick={() => setShareOpen(true)}>
                  <Share2 className="h-4 w-4" /> Share
                </Button>
                <Button variant="ghost" onClick={() => setReportOpen(true)}>
                  <Flag className="h-4 w-4" /> Report job
                </Button>
              </div>
              {isExternal && (
                <p className="mt-2 flex items-center gap-1 text-xs text-warning">
                  <ExternalLink className="h-3 w-3" /> External application — you will continue on the employer's site. Career141
                  tracking ends here.
                </p>
              )}
              {alreadyApplied && (
                <p className="mt-2 text-xs text-muted-foreground">
                  You applied {timeAgo(alreadyApplied.submittedAt)}.{" "}
                  <Link href={`/candidate/applications/${alreadyApplied.id}`} className="font-medium text-primary hover:underline">
                    Track this application
                  </Link>
                </p>
              )}
            </div>
          </Card>

          <Card>
            <Tabs
              tabs={[
                { id: "overview", label: "Overview" },
                { id: "requirements", label: "Requirements" },
                { id: "company", label: "Company" },
              ]}
              value={tab}
              onChange={setTab}
              className="px-4 pt-1"
            />
            <div className="p-4 sm:p-5">
              {tab === "overview" && (
                <div className="space-y-4">
                  <section>
                    <h2 className="text-sm font-semibold">About the role</h2>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{job.description}</p>
                  </section>
                  <section>
                    <h2 className="text-sm font-semibold">What you will do</h2>
                    <ul className="mt-1.5 space-y-1.5">
                      {job.responsibilities.map((r) => (
                        <li key={r} className="flex gap-2 text-[13px] leading-relaxed text-muted-foreground">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {r}
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h2 className="text-sm font-semibold">Benefits</h2>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {job.benefits.map((b) => (
                        <Badge key={b} tone="muted" className="px-2 py-1 text-xs font-normal">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </section>
                  {job.collections.length > 0 && (
                    <section className="rounded-md border border-primary/20 bg-primary-soft/40 p-3">
                      <p className="text-xs font-semibold text-primary">Opportunity collections</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        This role is included in {job.collections.join(", ")}. One job can appear in several relevant collections.
                      </p>
                    </section>
                  )}
                </div>
              )}

              {tab === "requirements" && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <h2 className="text-sm font-semibold">Required skills</h2>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {job.requiredSkills.map((s) => (
                          <Badge key={s} tone="primary">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold">Preferred skills</h2>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {job.preferredSkills.length ? (
                          job.preferredSkills.map((s) => (
                            <Badge key={s} tone="muted">
                              {s}
                            </Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground">None listed.</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-md border border-border">
                    <InfoRow label="Experience" value={experienceLabel(job.experience.min, job.experience.max, job.experience.mode)} />
                    <InfoRow label="Education" value={job.education} />
                    <InfoRow label="Employment type" value={job.employmentType} />
                    <InfoRow label="Work arrangement" value={job.workArrangement} />
                    <InfoRow label="Headcount" value={pluralize(job.headcount, "opening")} />
                    <InfoRow label="Application deadline" value={formatDate(job.deadline)} />
                    <InfoRow
                      label="Salary"
                      value={`${formatSalary(job, store.country)} · advertised monthly`}
                    />
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs font-semibold">Screening questions</p>
                    {job.questions.length ? (
                      <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[12px] text-muted-foreground">
                        {job.questions.map((q) => (
                          <li key={q.id}>
                            {q.question} {q.required ? <span className="text-destructive">*</span> : <span className="text-[11px]">(optional)</span>}
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">CV-only application.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === "company" && (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-md text-sm font-bold text-white"
                      style={{ backgroundColor: company.logoColor }}
                    >
                      {company.initials}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-semibold">{company.name}</p>
                        <VerificationBadge companyId={company.id} />
                      </div>
                      <p className="text-xs text-muted-foreground">{company.industry}</p>
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{company.about}</p>
                  <div className="rounded-md border border-border">
                    <InfoRow label="Locations" value={company.locations.join(" · ")} />
                    <InfoRow
                      label="Website"
                      value={
                        <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                          {company.website.replace("https://", "")} <ExternalLink className="h-3 w-3" />
                        </a>
                      }
                    />
                    <InfoRow
                      label="Open roles"
                      value={store.jobs.filter((j) => j.companyId === company.id && j.publicationState === "Live").length}
                    />
                    <InfoRow
                      label="Verified since"
                      value={company.verified ? formatDate(company.createdAt) : "Pending verification"}
                    />
                  </div>
                  <div className="flex gap-2">
                    <LinkButton href={`/companies/${company.id}`} variant="outline" size="sm">
                      <Building2 className="h-3.5 w-3.5" /> View company profile
                    </LinkButton>
                    {candidate && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          store.toggleFollowCompany(candidate.id, company.id);
                          toast(
                            candidate.followedCompanyIds.includes(company.id) ? "Unfollowed employer" : "Following employer",
                            "info",
                          );
                        }}
                      >
                        {candidate.followedCompanyIds.includes(company.id) ? "Following" : "Follow"}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {match && (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> How you match
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">Evidence from your profile, CV and answers. Nothing is auto-rejected.</p>
                </div>
                <Badge tone={match.score >= 70 ? "success" : match.score >= 45 ? "warning" : "muted"}>{match.score}% alignment</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <MatchSummary result={match} />
                <MatchBreakdown rows={match.rows} />
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Matching explains where you meet a requirement and where evidence is missing. Recruiters still review every
                  application manually.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>At a glance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <InfoRow label="Salary" value={formatSalary(job, store.country)} />
              <InfoRow label="Location" value={job.location.islandWide ? "Island Wide" : job.location.city} />
              <InfoRow label="Arrangement" value={job.workArrangement} />
              <InfoRow label="Type" value={job.employmentType} />
              <InfoRow label="Experience" value={experienceLabel(job.experience.min, job.experience.max, job.experience.mode)} />
              <InfoRow label="Deadline" value={formatDate(job.deadline)} />
              <InfoRow label="Applicants" value={store.applications.filter((a) => a.jobId === job.id).length} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Employer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded text-[11px] font-bold text-white"
                  style={{ backgroundColor: company.logoColor }}
                >
                  {company.initials}
                </span>
                <div>
                  <p className="font-medium">{company.name}</p>
                  <p className="text-[11px] text-muted-foreground">{company.website.replace("https://", "")}</p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{company.about}</p>
              <div className="flex flex-wrap gap-1">
                {company.locations.slice(0, 3).map((l) => (
                  <Badge key={l} tone="muted">
                    {l}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/30">
            <CardContent className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <BadgeCheck className="h-3.5 w-3.5 text-info" /> What the badge means
              </p>
              <p>Verified employers have submitted business registration and contact details reviewed by Career141.</p>
              <p>An unverified employer can still publish after payment; the badge reflects verification only.</p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {relatedJobs.length > 0 && (
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Similar roles</h2>
            <Link href="/jobs" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {relatedJobs.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </div>
      )}

      {candidate && (
        <ApplyFlow job={job} candidate={candidate} open={applyOpen} onClose={() => setApplyOpen(false)} />
      )}
      <ApplySignInPrompt open={signInOpen} onClose={() => setSignInOpen(false)} job={job} />

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share this job"
        description="Anyone with the link can view this vacancy."
        size="sm"
        footer={
          <Button variant="outline" onClick={() => setShareOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="space-y-3">
          <Field label="Job link">
            <Input readOnly value={link} />
          </Field>
          <Button
            className="w-full"
            onClick={() => {
              navigator.clipboard?.writeText(link);
              toast("Link copied to clipboard");
            }}
          >
            Copy link
          </Button>
          <p className="text-[11px] text-muted-foreground">Tip: share with a colleague or save it for later. No account is needed to read the advert.</p>
        </div>
      </Modal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this job"
        description="Reports are reviewed by Career141 moderators. The employer is never told who reported a job."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={report}>
              Submit report
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Reason" required>
            <Select value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              {["Misleading salary", "Duplicate advert", "Suspected scam", "Discriminatory content", "Incorrect location", "Other"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label="What should we check?" required>
            <Textarea value={reportDetail} onChange={(e) => setReportDetail(e.target.value)} placeholder="Describe the issue briefly" />
          </Field>
          <Alert tone="info" title="What happens next">
            An admin reviews the live job and company, then keeps it live, requests edits or removes it with an explanation to the
            employer.
          </Alert>
        </div>
      </Modal>

      <Modal
        open={externalOpen}
        onClose={() => setExternalOpen(false)}
        title="External application"
        description="This employer collects applications on their own careers site."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setExternalOpen(false)}>
              Cancel
            </Button>
            <a href={job.externalApplyUrl} target="_blank" rel="noreferrer" className={buttonClass("primary", "md")}>
              <ExternalLink className="h-4 w-4" /> Continue to employer site
            </a>
          </>
        }
      >
        <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-warning" /> This is an external application
          </p>
          <p>{job.externalApplyLabel ?? "Continue on the employer's careers site to submit your application."}</p>
          <p>Career141 will not track this application, CV views or messages for external submissions.</p>
        </div>
      </Modal>
    </div>
  );
}

function MatchBreakdown({ rows }: { rows: MatchRow[] }) {
  const [filter, setFilter] = React.useState<"all" | "Required" | "Preferred">("all");
  const [expanded, setExpanded] = React.useState<string | null>(rows[0]?.id ?? null);
  const filtered = rows.filter((r) => filter === "all" || r.type === filter);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex gap-1">
          {(["all", "Required", "Preferred"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                filter === f ? "border-primary bg-primary-soft text-primary" : "border-border text-muted-foreground",
              )}
            >
              {f === "all" ? "All requirements" : f}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">Tap a row for evidence</span>
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-md border border-border">
        {filtered.map((row) => {
          const open = expanded === row.id;
          return (
            <div key={row.id}>
              <button
                onClick={() => setExpanded(open ? null : row.id)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/40"
              >
                <span className="flex min-w-0 items-center gap-2 text-xs">
                  <Badge tone={statusTone(row.status)} className="w-[112px] justify-center">
                    {row.status}
                  </Badge>
                  <span className="truncate font-medium">{row.requirement}</span>
                  <span className="hidden shrink-0 rounded bg-muted px-1 text-[11px] uppercase text-muted-foreground sm:inline">
                    {row.type}
                  </span>
                </span>
                <ChevronDown className={cn("h-3 w-3 shrink-0 text-muted-foreground transition", open && "rotate-180")} />
              </button>
              {open && (
                <div className="bg-muted/20 px-3 pb-2.5 pt-1 text-xs leading-relaxed">
                  <p className="text-muted-foreground">{row.evidence}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground/80">
                    <Globe2 className="h-3 w-3" /> Source: {row.citation}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function JobDetailRoute({ params }: { params: { slug?: string[] } }) {
  const id = params.slug?.[1] ?? "";
  return <JobDetailPage jobId={id} mode="candidate" />;
}
