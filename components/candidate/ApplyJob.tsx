"use client";

import Link from "next/link";
import * as React from "react";
import { Bookmark, CheckCircle2, ExternalLink } from "lucide-react";
import { ApiError } from "@/lib/api";
import {
  Application,
  AppQuestion,
  Cv,
  errorText,
  listCvs,
  listSavedJobs,
  optionList,
  saveDraft,
  saveJob,
  startApplication,
  submitApplication,
  unsaveJob,
} from "@/lib/candidate";
import { Alert, Button, Field, Input, Modal, Select, Textarea, buttonClass, useToast } from "@/components/shared/ui";

/** Save / unsave on the job page. */
export function SaveJobButton({ jobId }: { jobId: string }) {
  const { toast } = useToast();
  const [saved, setSaved] = React.useState<boolean | null>(null);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    // shortcut: looks in the newest 50 saved jobs, so an older save shows as not saved; the API has no "is it saved" call (see GAPS).
    listSavedJobs().then(
      (p) => setSaved(p.items.some((i) => i.job.id === jobId)),
      () => setSaved(false),
    );
  }, [jobId]);
  const toggle = async () => {
    setBusy(true);
    try {
      if (saved) await unsaveJob(jobId);
      else await saveJob(jobId);
      setSaved(!saved);
      toast(saved ? "Removed from saved jobs" : "Saved. Find it under Saved.", "info");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" disabled={saved === null || busy} onClick={toggle}>
      <Bookmark className={saved ? "h-4 w-4 fill-current" : "h-4 w-4"} /> {saved ? "Saved" : "Save"}
    </Button>
  );
}

function QuestionField({ q, value, error, onChange }: { q: AppQuestion; value: string; error?: string; onChange: (v: string) => void }) {
  const options = optionList(q.options);
  let input: React.ReactNode;
  if (q.type === "YES_NO") {
    input = (
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose…</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </Select>
    );
  } else if (q.type === "SINGLE_CHOICE") {
    input = (
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </Select>
    );
  } else if (q.type === "MULTIPLE_CHOICE") {
    let picked: string[] = [];
    try {
      picked = value ? (JSON.parse(value) as string[]) : [];
    } catch {
      picked = [];
    }
    input = (
      <div className="space-y-1">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={picked.includes(o)}
              onChange={(e) => {
                const next = e.target.checked ? [...picked, o] : picked.filter((p) => p !== o);
                onChange(next.length ? JSON.stringify(next) : "");
              }}
            />
            {o}
          </label>
        ))}
      </div>
    );
  } else if (q.type === "NUMBER_MIN") {
    input = <Input type="number" min={0} value={value} onChange={(e) => onChange(e.target.value)} />;
  } else {
    input = <Textarea rows={3} maxLength={500} value={value} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <Field label={q.prompt} error={error}>
      {input}
    </Field>
  );
}

type Blocked = { code: string; message: string; url?: string };

/** Apply: start (or reopen) my draft, fill the CV and answers, send. All through the real API. */
export function ApplyDialog({ job, open, onClose }: { job: { id: string; title: string }; open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [app, setApp] = React.useState<Application | null>(null);
  const [cvs, setCvs] = React.useState<Cv[]>([]);
  const [cvId, setCvId] = React.useState("");
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [blocked, setBlocked] = React.useState<Blocked | null>(null);
  const [sent, setSent] = React.useState<Application | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setApp(null);
    setSent(null);
    setBlocked(null);
    setError("");
    setFieldErrors({});
    setLoading(true);
    startApplication(job.id)
      .then((a) => {
        setApp(a);
        setCvId(a.cvId ?? "");
        setAnswers(Object.fromEntries(a.answers.map((x) => [x.questionId, x.answer])));
        if (a.job.applyMethod !== "QUESTIONS") listCvs().then(setCvs, () => setCvs([]));
      })
      .catch((e) => {
        if (e instanceof ApiError) setBlocked({ code: e.code, message: e.message, url: typeof e.details?.url === "string" ? e.details.url : undefined });
        else setBlocked({ code: "ERROR", message: errorText(e) });
      })
      .finally(() => setLoading(false));
  }, [open, job.id]);

  const needsCv = !!app && app.job.applyMethod !== "QUESTIONS";
  const payload = () => ({
    ...(needsCv && cvId ? { cvId } : {}),
    answers: Object.entries(answers)
      .filter(([, v]) => v.trim())
      .map(([questionId, answer]) => ({ questionId, answer })),
  });

  const run = async (send: boolean) => {
    if (!app) return;
    setBusy(true);
    setError("");
    setFieldErrors({});
    try {
      const saved = await saveDraft(app.id, payload());
      if (send) setSent(await submitApplication(saved.id));
      else toast("Draft saved. You can finish it later from this job.", "info");
    } catch (e) {
      if (e instanceof ApiError && e.code === "ANSWER_INVALID" && typeof e.details?.questionId === "string") {
        setFieldErrors({ [e.details.questionId]: e.message });
      } else if (e instanceof ApiError && e.code === "APPLICATION_INCOMPLETE") {
        setError("Please answer every question and choose a CV before sending.");
      } else setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const noCv = needsCv && cvs.length === 0 && !cvId;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Apply: ${job.title}`}
      description={app ? `${app.job.companyName}${app.job.replyWithinDays ? ` promises a reply within ${app.job.replyWithinDays} days.` : ""}` : undefined}
      footer={
        app && !sent && !blocked ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => run(false)}>
              Save draft
            </Button>
            <Button disabled={busy || noCv} onClick={() => run(true)}>
              {busy ? "Sending…" : "Send application"}
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {loading && <p className="py-6 text-center text-xs text-muted-foreground">Preparing your application…</p>}

      {blocked && (
        <div className="space-y-3">
          <Alert tone={blocked.code === "ALREADY_APPLIED" ? "info" : "warning"}>{blocked.message}</Alert>
          {blocked.code === "APPLY_EXTERNALLY" && blocked.url && (
            <a href={blocked.url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md")}>
              <ExternalLink className="h-4 w-4" /> Apply on the company website
            </a>
          )}
          {blocked.code === "ALREADY_APPLIED" && (
            <Link href="/candidate/applications" className={buttonClass("outline", "md")}>
              See my applications
            </Link>
          )}
        </div>
      )}

      {sent && (
        <div className="space-y-3 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-primary" />
          <p className="text-sm font-semibold">Application sent</p>
          <p className="text-xs text-muted-foreground">{sent.receipt?.message ?? "The employer can now see your application."}</p>
          <Link href="/candidate/applications" className={buttonClass("primary", "md")}>
            See my applications
          </Link>
        </div>
      )}

      {app && !sent && !blocked && (
        <div className="space-y-3">
          {error && <Alert tone="destructive">{error}</Alert>}
          {needsCv && (
            <Field label="CV to send" hint="Your CV is frozen as it is when you send, so later edits do not change this application.">
              {cvs.length > 0 ? (
                <Select value={cvId} onChange={(e) => setCvId(e.target.value)}>
                  <option value="">Choose a CV…</option>
                  {cvs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label || c.file.originalName}
                      {c.isMain ? " (main)" : ""}
                    </option>
                  ))}
                </Select>
              ) : (
                <Alert tone="warning">
                  You have no CV yet. <Link href="/candidate/profile" className="underline">Add one in your profile</Link>, then come back.
                </Alert>
              )}
            </Field>
          )}
          {app.questions.map((q) => (
            <QuestionField key={q.id} q={q} value={answers[q.id] ?? ""} error={fieldErrors[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
          ))}
          {app.questions.length === 0 && !needsCv && <p className="text-xs text-muted-foreground">Nothing else is needed. Press Send application.</p>}
        </div>
      )}
    </Modal>
  );
}
