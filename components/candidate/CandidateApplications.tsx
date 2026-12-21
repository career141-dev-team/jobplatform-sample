"use client";

import Link from "next/link";
import * as React from "react";
import { Briefcase, Search } from "lucide-react";
import { formatDate, timeAgo } from "@/lib/utils";
import {
  Application,
  ApplicationRow,
  AppStatus,
  STATUS_LABEL,
  errorText,
  getApplication,
  listApplications,
  withdrawApplication,
} from "@/lib/candidate";
import { Alert, Badge, Button, Card, ConfirmDialog, Drawer, EmptyState, Input, buttonClass, useToast } from "@/components/shared/ui";

const TONE: Record<AppStatus, "success" | "warning" | "destructive" | "info" | "muted"> = {
  DRAFT: "muted",
  APPLIED: "info",
  SHORTLISTED: "success",
  ON_HOLD: "warning",
  NOT_SELECTED: "destructive",
  HIRED: "success",
  CLOSED: "muted",
  WITHDRAWN: "muted",
};
// Fixed words (the API sends no text for these). On hold uses the director's wording for the two-week silence rule.
const STATUS_NOTE: Partial<Record<AppStatus, string>> = {
  ON_HOLD: "There has been no feedback from the employer at this moment. If it moves forward, you'll definitely hear from us. For now, the position is considered on hold.",
  CLOSED: "This position is closed. Thank you for applying.",
  NOT_SELECTED: "The employer did not select your application this time. Keep going: new jobs are added every day.",
  WITHDRAWN: "You withdrew this application, so you cannot apply to this job again.",
};
const WITHDRAWABLE: AppStatus[] = ["APPLIED", "SHORTLISTED", "ON_HOLD"];

const eventLabel = (e: { type: string; toStatus: string | null }) => {
  switch (e.type) {
    case "draft_started":
      return "You started this application";
    case "submitted":
      return "Application sent";
    case "cv_viewed":
      return "The employer opened your CV";
    case "cv_downloaded":
      return "The employer downloaded your CV";
    case "message":
      return "The employer sent you a message";
    case "vacancy_closed":
      return "The vacancy closed";
    case "withdrawn":
      return "You withdrew this application";
    case "status_changed":
      return `Status changed to ${STATUS_LABEL[e.toStatus as AppStatus] ?? e.toStatus ?? "a new status"}`;
    default:
      return e.type.replace(/_/g, " ");
  }
};

function Detail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const { toast } = useToast();
  const [app, setApp] = React.useState<Application | null>(null);
  const [error, setError] = React.useState("");
  const [confirm, setConfirm] = React.useState(false);
  React.useEffect(() => {
    setApp(null);
    setError("");
    getApplication(id).then(setApp, (e) => setError(errorText(e)));
  }, [id]);
  if (error) return <Alert tone="destructive">{error}</Alert>;
  if (!app) return <p className="py-6 text-center text-xs text-muted-foreground">Loading…</p>;
  const answers = new Map(app.answers.map((a) => [a.questionId, a.answer]));
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold">{app.job.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <Badge tone={TONE[app.status]}>{STATUS_LABEL[app.status]}</Badge>
          <span className="text-xs text-muted-foreground">{app.job.companyName}</span>
          {app.submittedAt && <span className="text-xs text-muted-foreground">· sent {formatDate(app.submittedAt)}</span>}
        </div>
      </div>

      {STATUS_NOTE[app.status] && <Alert tone="info">{STATUS_NOTE[app.status]}</Alert>}

      {app.status === "DRAFT" && (
        <Alert tone="info" action={<Link href={`/candidate/jobs/${app.jobId}`} className={buttonClass("primary", "sm")}>Continue</Link>}>
          This application is not sent yet.
        </Alert>
      )}

      <section>
        <h3 className="text-xs font-semibold">Timeline</h3>
        <ol className="mt-2 space-y-2 border-l border-border pl-3">
          {app.timeline.map((e, i) => (
            <li key={i} className="text-xs">
              <p className="font-medium">{eventLabel(e)}</p>
              <p className="text-[11px] text-muted-foreground">{formatDate(e.createdAt)}</p>
            </li>
          ))}
        </ol>
      </section>

      {app.questions.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold">Your answers</h3>
          <dl className="mt-2 space-y-2">
            {app.questions.map((q) => (
              <div key={q.id}>
                <dt className="text-[11px] text-muted-foreground">{q.prompt}</dt>
                <dd className="text-xs">{answers.get(q.id) || "No answer"}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {WITHDRAWABLE.includes(app.status) && (
        <>
          <Button variant="outline" onClick={() => setConfirm(true)}>
            Withdraw application
          </Button>
          <ConfirmDialog
            open={confirm}
            onClose={() => setConfirm(false)}
            title="Withdraw this application?"
            description="This is final. You cannot apply to this job again after you withdraw."
            confirmLabel="Withdraw"
            destructive
            onConfirm={async () => {
              setConfirm(false);
              try {
                setApp(await withdrawApplication(app.id));
                toast("Application withdrawn", "info");
                onChanged();
              } catch (e) {
                toast(errorText(e), "error");
              }
            }}
          />
        </>
      )}
    </div>
  );
}

export function CandidateApplications({ applicationId }: { candidate?: unknown; applicationId?: string }) {
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<ApplicationRow[] | null>(null);
  const [error, setError] = React.useState("");
  const [open, setOpen] = React.useState<string | null>(applicationId ?? null);

  const load = React.useCallback(() => {
    listApplications(q.trim()).then(
      (p) => {
        setRows(p.items);
        setError("");
      },
      (e) => setError(errorText(e)),
    );
  }, [q]);
  React.useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-1">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">My applications</h1>
        <p className="text-xs text-muted-foreground">Every job you started or sent, with its latest status.</p>
      </div>
      <div className="relative mb-3 max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search by job title" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <Alert tone="destructive">{error}</Alert>}
      {!error && rows === null && <p className="py-10 text-center text-xs text-muted-foreground">Loading…</p>}
      {rows && rows.length === 0 && (
        <EmptyState
          icon={Briefcase}
          title="No applications yet"
          description="Open a job and press Apply now. It will show up here."
          action={<Link href="/candidate/jobs" className={buttonClass("primary", "md")}>Find jobs</Link>}
        />
      )}
      <div className="grid gap-2.5">
        {rows?.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{r.job.title}</p>
              <p className="text-xs text-muted-foreground">
                {r.job.companyName} · updated {timeAgo(r.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
              <Button size="sm" variant="outline" onClick={() => setOpen(r.id)}>
                View
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} title="Application">
        {open && <Detail id={open} onChanged={load} />}
      </Drawer>
    </div>
  );
}
