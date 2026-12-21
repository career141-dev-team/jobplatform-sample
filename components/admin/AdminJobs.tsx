"use client";

import * as React from "react";
import { Briefcase } from "lucide-react";
import { decideJob, getJobReview, JobDecision, listHeldJobs, listJobReports } from "@/lib/admin";
import { errorText } from "@/lib/candidate";
import { useLoad } from "@/lib/public";
import { timeAgo } from "@/lib/utils";
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, Tabs, Textarea, useToast } from "@/components/shared/ui";

const DECISIONS: { id: JobDecision; label: string; note: string }[] = [
  { id: "KEEP", label: "Approve", note: "The job goes live for the days that were paid for." },
  { id: "REQUEST_EDITS", label: "Ask for edits", note: "Sent back to the client with your reason." },
  { id: "REMOVE", label: "Reject", note: "Removed. The client sees your reason." },
];
const words = (s: string) => s.toLowerCase().replace(/_/g, " ");

/** Held jobs (checked before going live) and reported jobs: approve, ask for edits or reject, always with a reason. */
export function AdminJobs() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState("held");
  const [version, setVersion] = React.useState(0);
  const [open, setOpen] = React.useState<{ id: string; title: string } | null>(null);
  const held = useLoad(listHeldJobs, [version]);
  const reports = useLoad(listJobReports, [version]);

  const rows =
    tab === "held"
      ? (held.data?.items ?? []).map((j) => ({ key: j.id, id: j.id, title: j.title, company: j.company.name, why: j.holdReasons.map(words).join(", "), at: j.updatedAt }))
      : (reports.data?.items ?? []).map((r) => ({ key: r.id, id: r.job.id, title: r.job.title, company: r.job.company.name, why: `Reported: ${words(r.reason)}`, at: r.createdAt }));
  const state = tab === "held" ? held : reports;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Jobs & moderation</h1>
      <p className="mb-3 text-xs text-muted-foreground">Jobs the scam check held, and jobs candidates reported. Every decision needs a reason and is kept in the audit log.</p>
      <Tabs
        tabs={[
          { id: "held", label: "Held jobs", count: held.data?.total },
          { id: "reported", label: "Reported jobs", count: reports.data?.total },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />
      {state.error && <Alert tone="destructive">{state.error}</Alert>}
      {state.loading && <p className="text-xs text-muted-foreground">Loading…</p>}
      {!state.loading && !state.error && rows.length === 0 && (
        <Card>
          <EmptyState icon={Briefcase} title={tab === "held" ? "No held jobs" : "No reported jobs"} description="Nothing is waiting for a decision." />
        </Card>
      )}
      <div className="grid gap-2">
        {rows.map((r) => (
          <Card key={r.key} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{r.title}</p>
              <p className="text-xs text-muted-foreground">
                {r.company} · waiting {timeAgo(r.at)}
              </p>
              {r.why && <Badge tone="warning">{r.why}</Badge>}
            </div>
            <Button size="sm" onClick={() => setOpen({ id: r.id, title: r.title })}>
              Review
            </Button>
          </Card>
        ))}
      </div>
      {open && (
        <Decide
          job={open}
          onClose={() => setOpen(null)}
          onDone={(msg) => {
            toast(msg);
            setOpen(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function Decide({ job, onClose, onDone }: { job: { id: string; title: string }; onClose: () => void; onDone: (msg: string) => void }) {
  const review = useLoad(() => getJobReview(job.id), [job.id]);
  const [decision, setDecision] = React.useState<JobDecision>("KEEP");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const j = review.data;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await decideJob(job.id, decision, reason.trim());
      onDone(`Done: the job is now ${words(r.status)}.`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={job.title}
      description={j ? `${j.company.name} · company level ${words(j.company.verificationLevel)}` : "Loading the job…"}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || reason.trim().length < 5}>
            {busy ? "Saving…" : "Save decision"}
          </Button>
        </>
      }
    >
      {review.error && <Alert tone="destructive">{review.error}</Alert>}
      {j && (
        <div className="space-y-3 text-xs">
          {j.holdReasons.length > 0 && (
            <Alert tone="warning" title="Why it was held">
              {j.holdReasons.map(words).join(", ")}
            </Alert>
          )}
          <div className="flex flex-wrap gap-1.5">
            <Badge>{words(j.status)}</Badge>
            {j.employmentType && <Badge>{words(j.employmentType)}</Badge>}
            {j.workplaceType && <Badge>{words(j.workplaceType)}</Badge>}
            {j.salaryMin ? (
              <Badge>
                {j.salaryCurrency} {(j.salaryMin / 100).toLocaleString()}
                {j.salaryMax ? ` – ${(j.salaryMax / 100).toLocaleString()}` : ""}
              </Badge>
            ) : null}
          </div>
          {j.company.website && <p className="text-muted-foreground">Website: {j.company.website}</p>}
          <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md border border-border p-2 leading-relaxed">{j.description || "No description."}</p>
          {j.reports.length > 0 && (
            <div>
              <p className="mb-1 font-semibold">Reports ({j.reports.length})</p>
              {j.reports.map((r) => (
                <p key={r.id} className="text-muted-foreground">
                  {words(r.reason)}
                  {r.details ? `: ${r.details}` : ""}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {DECISIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDecision(d.id)}
            className={`rounded-md border p-2 text-left text-xs ${decision === d.id ? "border-primary bg-primary-soft/40" : "border-border"}`}
          >
            <span className="font-semibold">{d.label}</span>
            <span className="mt-0.5 block text-muted-foreground">{d.note}</span>
          </button>
        ))}
      </div>
      <Field label="Reason" hint="At least 5 characters. The client sees it, and it is saved in the audit log." className="mt-3">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} />
      </Field>
      {error && (
        <div className="mt-2">
          <Alert tone="destructive">{error}</Alert>
        </div>
      )}
    </Modal>
  );
}
