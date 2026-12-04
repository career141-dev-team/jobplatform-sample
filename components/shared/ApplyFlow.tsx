"use client";

import Link from "next/link";
import * as React from "react";
import { AlertCircle, Check, CheckCircle2, FileText, Loader2, Paperclip, Send, ShieldCheck, Upload } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate, Job } from "@/types";
import { formatDate, uid } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Field,
  Input,
  Modal,
  Progress,
  Textarea,
  buttonClass,
  useToast,
} from "@/components/shared/ui";

const steps = ["CV & contact", "Screening questions", "Review checklist", "Confirmation"];

export function ApplyFlow({
  job,
  candidate,
  open,
  onClose,
}: {
  job: Job;
  candidate: Candidate;
  open: boolean;
  onClose: () => void;
}) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const existing = store.applications.find(
    (a) => a.jobId === job.id && a.candidateId === candidate.id && !a.withdrawn,
  );
  const draft = store.drafts.find((d) => d.jobId === job.id && d.candidateId === candidate.id);
  const [step, setStep] = React.useState(0);
  const [cvId, setCvId] = React.useState(candidate.defaultCvId || candidate.cvFiles[0]?.id || "");
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [contact, setContact] = React.useState({
    name: candidate.name,
    email: candidate.email,
    phone: candidate.phone,
  });
  const [checklist, setChecklist] = React.useState({ cv: false, answers: false, contact: false, snapshot: false });
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedId, setSubmittedId] = React.useState<string | null>(null);
  const [draftSavedAt, setDraftSavedAt] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setStep(0);
    setSubmittedId(null);
    setDraftSavedAt(null);
    setError("");
    setChecklist({ cv: false, answers: false, contact: false, snapshot: false });
    setCvId(draft?.cvId ?? candidate.defaultCvId ?? candidate.cvFiles[0]?.id ?? "");
    setAnswers(draft?.answers ?? {});
    setContact(draft?.contact ?? { name: candidate.name, email: candidate.email, phone: candidate.phone });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, job.id]);

  const requiredQuestions = job.questions.filter((q) => q.required);
  const missingRequired = requiredQuestions.filter((q) => !answers[q.id]?.trim());
  const needsCv = job.applicationMode !== "questions";
  const needsQuestions = job.applicationMode !== "cv";

  const saveDraft = (nextStep: number) => {
    store.saveApplicationDraft({ jobId: job.id, candidateId: candidate.id, step: nextStep, cvId, answers, contact });
    setDraftSavedAt(new Date().toISOString());
    toast("Draft saved. You can finish this application later.", "info");
  };

  const uploadCv = (file: File) => {
    const id = uid("cv");
    store.addCandidateCv(candidate.id, {
      id,
      label: file.name.replace(/\.(pdf|docx?|txt)$/i, ""),
      fileName: file.name,
      updatedAt: new Date().toISOString(),
      content: {
        headline: candidate.headline,
        summary: candidate.summary,
        skills: candidate.skills,
        yearsExperience: candidate.yearsExperience,
        education: candidate.education.map((e) => e.qualification).join(", "),
        experience: candidate.experience.map((e) => ({
          title: e.title,
          company: e.company,
          period: e.period,
          description: e.description,
        })),
      },
    });
    setCvId(id);
    toast("CV uploaded and parsed. Review the extracted details in Profile.", "success");
  };

  const canContinue = () => {
    if (step === 0) return Boolean(cvId || !needsCv) && Boolean(contact.name.trim() && contact.email.trim() && contact.phone.trim());
    if (step === 1) return needsQuestions ? missingRequired.length === 0 : true;
    if (step === 2) return Object.values(checklist).every(Boolean);
    return true;
  };

  const submit = () => {
    setSubmitting(true);
    setError("");
    setTimeout(() => {
      const result = store.applyToJob({
        jobId: job.id,
        candidateId: candidate.id,
        cvId,
        answers,
        contact,
        source: "Career141 search",
      });
      setSubmitting(false);
      if (!result.ok) {
        setError(result.message);
        toast(result.message, "error");
        return;
      }
      setSubmittedId(result.id ?? null);
      setStep(3);
      toast("Application submitted", "success");
    }, 650);
  };

  const selectedCv = candidate.cvFiles.find((f) => f.id === cvId);
  const content = (
    <div className="space-y-4">
      {existing && step !== 3 && (
        <Alert tone="warning" title="You already applied to this role">
          A submission exists for {job.title} on {formatDate(existing.submittedAt)}. Duplicate applications are blocked.{" "}
          <Link href={`/candidate/applications/${existing.id}`} className="font-medium text-primary hover:underline">
            View application
          </Link>
        </Alert>
      )}

      <div className="flex items-center gap-1.5">
        {steps.map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-1.5">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                  i < step
                    ? "bg-primary text-primary-foreground"
                    : i === step
                      ? "bg-primary-soft text-primary ring-1 ring-primary/40"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {i < step ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className={`hidden text-[11px] sm:block ${i === step ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-primary/50" : "bg-border"}`} />}
          </React.Fragment>
        ))}
      </div>
      <Progress value={(step / 3) * 100} />
      {draftSavedAt && step < 3 && (
        <p className="text-[11px] text-success">
          Draft saved at {new Date(draftSavedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} — you can leave and resume later.
        </p>
      )}

      {existing && step !== 3 ? null : step === 0 && (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold">Choose the CV to submit</p>
            <div className="space-y-1.5">
              {candidate.cvFiles.map((cv) => (
                <label
                  key={cv.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition ${
                    cvId === cv.id ? "border-primary bg-primary-soft/40" : "border-border hover:border-primary/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="cv"
                    checked={cvId === cv.id}
                    onChange={() => setCvId(cv.id)}
                    className="mt-1 accent-[hsl(var(--primary))]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{cv.label}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{cv.fileName}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {cv.content.skills.slice(0, 3).map((s) => (
                        <Badge key={s} tone="muted">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">Updated {formatDate(cv.updatedAt)}</span>
                </label>
              ))}
              {candidate.cvFiles.length === 0 && (
                <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  No CV on file. Upload one to continue.
                </p>
              )}
            </div>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary hover:underline">
              <Upload className="h-3 w-3" /> Upload a new CV (PDF or DOCX)
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadCv(file);
                }}
              />
            </label>
          </div>

          <div className="rounded-md border border-border p-3">
            <p className="mb-2 text-xs font-semibold">Confirm contact details</p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Full name" required>
                <Input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
              </Field>
              <Field label="Phone" required>
                <Input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
              </Field>
              <Field label="Email" required className="sm:col-span-2">
                <Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
              </Field>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              These details are shared only with this employer for this application.
            </p>
          </div>
        </div>
      )}

      {!existing && step === 1 && (
        <div className="space-y-3">
          {needsQuestions && job.questions.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground">
                {requiredQuestions.length} required · {job.questions.length - requiredQuestions.length} optional. Answers are saved in your application snapshot.
              </p>
              {job.questions.map((q) => (
                <Field key={q.id} label={q.question} required={q.required} optional={!q.required}>
                  {q.type === "text" ? (
                    <Textarea
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      placeholder="Type your answer"
                    />
                  ) : q.type === "yesno" ? (
                    <div className="flex gap-2">
                      {["Yes", "No"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setAnswers({ ...answers, [q.id]: v })}
                          className={`rounded-md border px-4 py-1.5 text-xs ${
                            answers[q.id] === v ? "border-primary bg-primary-soft text-primary" : "border-border"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(q.options ?? []).map((v) => (
                        <button
                          key={v}
                          onClick={() => setAnswers({ ...answers, [q.id]: v })}
                          className={`rounded-md border px-3 py-1.5 text-xs ${
                            answers[q.id] === v ? "border-primary bg-primary-soft text-primary" : "border-border"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  )}
                </Field>
              ))}
              {missingRequired.length > 0 && (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" /> {missingRequired.length} required question
                  {missingRequired.length === 1 ? "" : "s"} still unanswered.
                </p>
              )}
            </>
          ) : (
            <Alert tone="info" title="No screening questions">
              This employer accepts a CV-only application. Your CV snapshot will be shared with the recruiter.
            </Alert>
          )}
        </div>
      )}

      {!existing && step === 2 && (
        <div className="space-y-3">
          <div className="rounded-md border border-border">
            <div className="border-b border-border bg-muted/40 px-3 py-2 text-xs font-semibold">Pre-submit checklist</div>
            <div className="space-y-2.5 p-3">
              {needsCv && (
                <Checkbox
                  checked={checklist.cv}
                  onChange={(e) => setChecklist({ ...checklist, cv: e.target.checked })}
                  label={`CV attached — ${selectedCv?.fileName ?? "no CV selected"}`}
                  description="This exact version will be stored in your application snapshot."
                />
              )}
              {needsQuestions && (
                <Checkbox
                  checked={checklist.answers}
                  onChange={(e) => setChecklist({ ...checklist, answers: e.target.checked })}
                  label={`All required screening answers provided (${requiredQuestions.length - missingRequired.length}/${requiredQuestions.length})`}
                  description={missingRequired.length ? "Some required answers are still missing." : "Required answers complete."}
                />
              )}
              <Checkbox
                checked={checklist.contact}
                onChange={(e) => setChecklist({ ...checklist, contact: e.target.checked })}
                label={`Contact details confirmed — ${contact.email} · ${contact.phone}`}
              />
              <Checkbox
                checked={checklist.snapshot}
                onChange={(e) => setChecklist({ ...checklist, snapshot: e.target.checked })}
                label="I understand later profile edits will not change this submitted CV or these answers"
                description="Career141 stores an immutable snapshot with the application."
              />
            </div>
          </div>
          {error && <Alert tone="destructive" title="Could not submit">{error}</Alert>}
          <div className="rounded-md border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
            <p className="mb-1 font-semibold text-foreground">What happens next</p>
            <p>• {job.notificationRecipients.join(", ")} at the employer receives your application and match evidence.</p>
            <p>• You receive a confirmation and can track activity in Applications.</p>
            <p>• CV views and downloads notify you once — they are recruiter activity, not a shortlisting decision.</p>
            <p>• This vacancy closes {formatDate(job.deadline)}.</p>
          </div>
        </div>
      )}

      {step === 3 && submittedId && (
        <div className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-semibold">Application submitted</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your application for {job.title} was submitted to{" "}
              {store.companies.find((c) => c.id === job.companyId)?.name}. A snapshot of your CV and answers has been saved.
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3 text-left text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-success" /> Snapshot confirmed
            </p>
            <p className="mt-1">
              {store.applications.find((a) => a.id === submittedId)?.snapshot.cvFileName ?? "CV"} ·{" "}
              {store.applications.find((a) => a.id === submittedId)?.snapshot.answers.length ?? 0} answers
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href={`/candidate/applications/${submittedId}`} className={buttonClass("primary", "sm")}>
              View application
            </Link>
            <Link href="/candidate/jobs" className={buttonClass("outline", "sm")}>
              Keep searching
            </Link>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? "Application already submitted" : `Apply — ${job.title}`}
      description={`${store.companies.find((c) => c.id === job.companyId)?.name ?? ""} · Step ${Math.min(step + 1, 4)} of 4`}
      size="lg"
      footer={
        step === 3 ? (
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))}>
                Back
              </Button>
            )}
            <Button variant="secondary" onClick={() => saveDraft(step)}>
              <Paperclip className="h-3.5 w-3.5" /> Save draft
            </Button>
            {step < 2 ? (
              <Button
                disabled={!canContinue() || Boolean(existing)}
                onClick={() => {
                  if (step === 0 && !canContinue()) {
                    toast("Select a CV and complete your contact details.", "error");
                    return;
                  }
                  if (step === 1 && !canContinue()) {
                    toast("Answer all required screening questions before continuing.", "error");
                    return;
                  }
                  saveDraft(step + 1);
                  setStep((s) => s + 1);
                }}
              >
                Continue
              </Button>
            ) : (
              <Button disabled={!canContinue() || submitting || Boolean(existing)} onClick={submit}>
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {submitting ? "Submitting…" : "Submit application"}
              </Button>
            )}
          </>
        )
      }
    >
      {content}
    </Modal>
  );
}

export function ApplySignInPrompt({
  open,
  onClose,
  job,
}: {
  open: boolean;
  onClose: () => void;
  job: Job;
}) {
  const store = usePlatformStore();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in to apply"
      description={`${job.title} · ${store.companies.find((c) => c.id === job.companyId)?.name ?? ""}`}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Keep browsing
          </Button>
          <Link href={`/auth?intent=candidate&next=/jobs/${job.id}`} className={buttonClass("primary", "md")}>
            Sign in or create account
          </Link>
        </>
      }
    >
      <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        <p className="flex items-center gap-2 text-foreground">
          <FileText className="h-4 w-4 text-primary" /> You can browse every job without an account.
        </p>
        <p>Signing in lets you apply, save roles and receive CV activity updates. A basic account is enough to start.</p>
        <p className="rounded-md bg-muted/50 p-2 text-xs">
          Demo: sign in as <span className="font-medium text-foreground">Kasun Perera</span> to apply with a complete profile.
        </p>
      </div>
    </Modal>
  );
}

export { steps as applySteps };
