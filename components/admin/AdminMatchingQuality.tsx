"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, ListChecks, Search, Sparkles, Wrench } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { matchApplication } from "@/lib/matching";
import { formatDateTime, percent } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Modal,
  Select,
  Stat,
  Textarea,
  useToast,
} from "@/components/shared/ui";
import { MatchTable } from "@/components/shared/JobBits";

export function AdminMatchingQuality() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  const [onlyFlagged, setOnlyFlagged] = React.useState(true);
  const [reviewed, setReviewed] = React.useState<string[]>([]);
  const [correction, setCorrection] = React.useState<{ applicationId: string; rowId: string; requirement: string } | null>(null);
  const [note, setNote] = React.useState("");
  const [ruleId, setRuleId] = React.useState<string | null>(null);

  const audits = store.applications
    .map((application) => {
      const job = store.jobs.find((j) => j.id === application.jobId);
      const candidate = store.candidates.find((c) => c.id === application.candidateId);
      const match = job
        ? matchApplication(job, {
            skills: application.snapshot.cv.skills,
            yearsExperience: application.snapshot.cv.yearsExperience,
            education: application.snapshot.cv.education,
          })
        : null;
      const flaggedRows = match?.rows.filter((r) => r.type === "Required" && (r.status === "Unknown" || r.status === "Below requirement")) ?? [];
      return { application, job, candidate, match, flaggedRows };
    })
    .filter((item) => {
      if (!item.match) return false;
      if (onlyFlagged && item.flaggedRows.length === 0) return false;
      if (search) {
        const haystack = `${item.candidate?.name} ${item.job?.title}`.toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    });

  const allRows = store.applications.flatMap((app) => {
    const job = store.jobs.find((j) => j.id === app.jobId);
    if (!job) return [];
    return matchApplication(job, {
      skills: app.snapshot.cv.skills,
      yearsExperience: app.snapshot.cv.yearsExperience,
      education: app.snapshot.cv.education,
    }).rows;
  });
  const evidenceRows = allRows.filter((r) => r.status === "Relevant evidence").length;
  const unknownRows = allRows.filter((r) => r.status === "Unknown").length;
  const unsupported = store.applications.filter((app) => {
    const job = store.jobs.find((j) => j.id === app.jobId);
    if (!job) return false;
    return matchApplication(job, {
      skills: app.snapshot.cv.skills,
      yearsExperience: app.snapshot.cv.yearsExperience,
      education: app.snapshot.cv.education,
    }).rows.some((r) => r.type === "Required" && r.status === "Unknown");
  }).length;

  const rules = [
    {
      id: "rule-skills",
      title: "Skill evidence",
      summary: "Exact skill match = Meets. Related token match = Relevant evidence. No supporting data = Unknown.",
      detail:
        "Skills are compared case-insensitively. A partial or related token (for example 'SAP MM' against 'SAP') is reported as Relevant evidence, never as Meets. Missing information is shown as Unknown rather than inferred.",
      weight: "Required ×2 · Preferred ×1",
    },
    {
      id: "rule-experience",
      title: "Experience thresholds",
      summary: "Minimum roles compare recorded years; one year below is Relevant evidence, further below is Below requirement.",
      detail:
        "Ranged roles require years within the range. One year outside a range is Relevant evidence. Experience is taken from the submitted CV snapshot, not the live profile.",
      weight: "Required ×2",
    },
    {
      id: "rule-education",
      title: "Education relevance",
      summary: "Education is a preferred signal only; it never auto-rejects an application.",
      detail:
        "Token overlap between the requirement and the candidate's qualification marks Meets, otherwise Relevant evidence if any education exists, or Unknown.",
      weight: "Preferred ×1",
    },
    {
      id: "rule-guardrails",
      title: "No auto-rejection",
      summary: "Scores never reject applications. Recruiters must review requirements manually.",
      detail:
        "The alignment score is a summary only. Every row links to CV, profile or answer evidence, and screening answers stay separate from CV relevance. Admin can correct data or rules and the change is audited.",
      weight: "Policy",
    },
  ];
  const selectedRule = rules.find((r) => r.id === ruleId);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Matching quality</h1>
        <p className="text-xs text-muted-foreground">
          Inspect explainable matching evidence, correct data and record changes. Monitor false or unsupported matches.
        </p>
      </div>

      <div className="mb-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Evaluated requirements" value={allRows.length} icon={ListChecks} note={`${store.applications.length} applications`} />
        <Stat label="With relevant evidence" value={percent(evidenceRows, Math.max(allRows.length, 1)) + "%"} icon={Sparkles} tone="info" note={`${evidenceRows} rows`} />
        <Stat label="Unknown required evidence" value={unknownRows} icon={AlertCircle} tone="warning" note="Shown rather than guessed" />
        <Stat label="Applications needing review" value={unsupported} icon={AlertCircle} tone="danger" note="At least one required unknown" />
      </div>

      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate or job" className="h-8 pl-8 text-xs" />
        </div>
        <label className="flex items-center gap-2 rounded border border-border px-2 py-1.5 text-[11px]">
          <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="h-3.5 w-3.5" />
          Only flagged
        </label>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1fr_320px]">
        <div className="space-y-2.5">
          {audits.map(({ application, job, candidate, match, flaggedRows }) => {
            const allReviewed = flaggedRows.every((row) => reviewed.includes(`${application.id}-${row.id}`));
            return (
              <Card key={application.id}>
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle>{candidate?.name} · {job?.title}</CardTitle>
                    <p className="text-[11px] text-muted-foreground">
                      {candidate?.yearsExperience} years · submitted {formatDateTime(application.submittedAt)} · source {application.source}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={match && match.score >= 70 ? "success" : match && match.score >= 45 ? "warning" : "muted"}>
                      {match?.score}% alignment
                    </Badge>
                    {flaggedRows.length === 0 ? (
                      <Badge tone="success"><CheckCircle2 className="mr-1 h-2.5 w-2.5" /> Clear</Badge>
                    ) : allReviewed ? (
                      <Badge tone="info">Reviewed</Badge>
                    ) : (
                      <Badge tone="warning">{flaggedRows.length} flagged</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {match && <MatchTable rows={match.rows} title="Evidence used in this evaluation" compact />}
                  {flaggedRows.length > 0 && (
                    <div className="space-y-1.5 rounded-md border border-warning/30 bg-warning-soft/30 p-2">
                      <p className="text-[11px] font-semibold">Flagged required evidence</p>
                      {flaggedRows.map((row) => {
                        const key = `${application.id}-${row.id}`;
                        const done = reviewed.includes(key);
                        return (
                          <div key={row.id} className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                            <span>
                              {row.requirement} — <span className="text-muted-foreground">{row.status}</span>
                            </span>
                            {done ? (
                              <Badge tone="success"><CheckCircle2 className="mr-1 h-2.5 w-2.5" /> Correction recorded</Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setCorrection({ applicationId: application.id, rowId: row.id, requirement: row.requirement });
                                  setNote(
                                    row.status === "Unknown"
                                      ? `Requested CV/profile evidence for ${row.requirement}; recruiter instructed to review manually.`
                                      : `Confirmed ${row.requirement} is below requirement; no automatic rejection applied.`,
                                  );
                                }}
                              >
                                <Wrench className="h-2.5 w-2.5" /> Fix
                              </Button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {audits.length === 0 && (
            <Card>
              <CardContent>
                <p className="py-6 text-center text-xs text-muted-foreground">No applications match this filter.</p>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-2.5">
          <Card>
            <CardHeader>
              <CardTitle>Matching rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {rules.map((rule) => (
                <div key={rule.id} className="rounded border border-border p-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-semibold">{rule.title}</p>
                    <Badge tone="muted">{rule.weight}</Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{rule.summary}</p>
                  <button onClick={() => setRuleId(rule.id)} className="mt-1 text-[11px] font-medium text-primary hover:underline">
                    Inspect rule
                  </button>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="bg-muted/30">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                <AlertCircle className="h-3 w-3 text-warning" /> Quality guardrails
              </p>
              Evidence is never inferred from a job title alone. Missing data is shown as Unknown. A correction request is written to
              the audit log and does not silently rewrite a submitted snapshot.
            </CardContent>
          </Card>
        </aside>
      </div>

      <Modal
        open={Boolean(correction)}
        onClose={() => setCorrection(null)}
        title="Record a matching correction"
        description={correction?.requirement}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCorrection(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!correction) return;
                if (!note.trim()) {
                  toast("Add a correction note.", "error");
                  return;
                }
                store.logAdminAction(
                  "Matching evidence corrected",
                  correction.requirement,
                  `Application ${correction.applicationId}: ${note}`,
                );
                setReviewed((r) => [...r, `${correction.applicationId}-${correction.rowId}`]);
                toast("Correction recorded in the audit log.", "success");
                setCorrection(null);
              }}
            >
              Record correction
            </Button>
          </>
        }
      >
        <Field label="Correction note" required>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
        </Field>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Candidate snapshots are immutable. Corrections update the review decision and audit trail, not the submitted evidence.
        </p>
      </Modal>

      <Modal
        open={Boolean(selectedRule)}
        onClose={() => setRuleId(null)}
        title={selectedRule?.title ?? "Matching rule"}
        description={selectedRule?.weight}
        size="md"
        footer={<Button variant="outline" onClick={() => setRuleId(null)}>Close</Button>}
      >
        <p className="text-xs leading-relaxed text-muted-foreground">{selectedRule?.detail}</p>
      </Modal>
    </div>
  );
}
