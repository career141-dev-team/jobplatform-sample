"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { CheckCircle2, Plus, Sparkles, Trash2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import { errorText } from "@/lib/candidate";
import {
  JobView,
  Package,
  QuestionInput,
  Quote,
  cancelCheckout,
  createJobDraft,
  createOrder,
  getJobDraft,
  getPackages,
  getQuote,
  goToCheckout,
  money,
  patchJob,
  submitJob,
  suggestQuestions,
} from "@/lib/employer";
import { Place, loadChildren, useReference } from "@/lib/public";
import { useAuthStore } from "@/store/useAuthStore";
import { Alert, Badge, Button, Card, Field, Input, Select, Textarea, buttonClass } from "@/components/shared/ui";

const STEPS = ["Details", "Requirements and pay", "How to apply", "Preview and pay"];
const TYPES: [string, string][] = [
  ["FULL_TIME", "Full-time"],
  ["PART_TIME", "Part-time"],
  ["CONTRACT", "Contract"],
  ["INTERNSHIP", "Internship"],
  ["TEMPORARY", "Temporary"],
];
const WORKPLACES: [string, string][] = [
  ["ONSITE", "Onsite"],
  ["HYBRID", "Hybrid"],
  ["REMOTE", "Remote"],
];
const QTYPES: [QuestionInput["type"], string][] = [
  ["YES_NO", "Yes or no"],
  ["SINGLE_CHOICE", "Pick one"],
  ["MULTIPLE_CHOICE", "Pick several"],
  ["NUMBER_MIN", "A number"],
  ["SHORT_TEXT", "Short text"],
];
const FIELD_LABEL: Record<string, string> = {
  jobFunctionId: "Job function",
  industryId: "Industry",
  locations: "Location",
  description: "Description",
  requirements: "At least one requirement",
  salary: "Salary range (minimum and maximum)",
  closingDate: "A closing date in the future",
  replyWithinDays: "Reply within how many days",
  questions: "At least one screening question",
};
const needsOptions = (t: QuestionInput["type"]) => t === "SINGLE_CHOICE" || t === "MULTIPLE_CHOICE";
const plain = (html: string) => html.replace(/<\/p>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const toHtml = (text: string) =>
  text
    .split(/\n{1,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
    .join("");
const cents = (v: string) => Math.round(Number(v) * 100);

/** The 4-step posting wizard on the real API: save each step, preview, price, pay. */
export function PostJob({ companyId, jobId: startId }: { companyId: string; jobId?: string }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const ref = useReference();
  const [step, setStep] = React.useState(1);
  const [jobId, setJobId] = React.useState<string | null>(startId ?? null);
  const [status, setStatus] = React.useState("DRAFT");
  const [loading, setLoading] = React.useState(!!startId);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [missing, setMissing] = React.useState<string[]>([]);

  const [f, setF] = React.useState({
    title: "",
    employmentType: "FULL_TIME",
    workplaceType: "ONSITE",
    jobFunctionId: "",
    industryId: "",
    islandWide: false,
    description: "",
    salaryMin: "",
    salaryMax: "",
    applyMethod: "CV",
    closingDate: "",
    replyWithinDays: "", // no default: the promise to candidates is the employer's own choice
  });
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const [province, setProvince] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [city, setCity] = React.useState("");
  const [districts, setDistricts] = React.useState<Place[]>([]);
  const [cities, setCities] = React.useState<Place[]>([]);
  const [placeName, setPlaceName] = React.useState("");
  const [reqs, setReqs] = React.useState<{ text: string; isRequired: boolean }[]>([{ text: "", isRequired: true }]);
  const [questions, setQuestions] = React.useState<QuestionInput[]>([]);
  const [optionText, setOptionText] = React.useState<Record<number, string>>({});
  const [aiOff, setAiOff] = React.useState(false);
  const [aiBusy, setAiBusy] = React.useState(false);

  React.useEffect(() => {
    setDistrict("");
    setCity("");
    setCities([]);
    if (province) void loadChildren(province).then(setDistricts);
    else setDistricts([]);
  }, [province]);
  React.useEffect(() => {
    setCity("");
    if (district) void loadChildren(district).then(setCities);
    else setCities([]);
  }, [district]);

  const absorb = (j: JobView) => {
    setStatus(j.status);
    setMissing((j.missing ?? []).map((m) => (typeof m === "string" ? m : m.field)));
  };

  // Continue a saved draft: fill the form from what the API holds.
  React.useEffect(() => {
    if (!startId) return;
    getJobDraft(companyId, startId).then(
      (j) => {
        absorb(j);
        if (j.status === "AWAITING_PAYMENT") setStep(4);
        setF((x) => ({
          ...x,
          title: j.title ?? "",
          employmentType: j.employmentType ?? x.employmentType,
          workplaceType: j.workplaceType ?? x.workplaceType,
          jobFunctionId: j.jobFunctionId ?? "",
          industryId: j.industryId ?? "",
          islandWide: !!j.islandWide,
          description: plain(j.description ?? ""),
          salaryMin: j.salaryMin ? String(j.salaryMin / 100) : "",
          salaryMax: j.salaryMax ? String(j.salaryMax / 100) : "",
          applyMethod: j.applyMethod ?? "CV",
          closingDate: j.closingDate ? j.closingDate.slice(0, 10) : "",
          replyWithinDays: j.replyWithinDays ? String(j.replyWithinDays) : "",
        }));
        const place = j.locations?.[0];
        setPlaceName(place?.name ?? place?.location?.name ?? "");
        if (j.requirements?.length) setReqs(j.requirements.map((r) => ({ text: r.text, isRequired: r.isRequired })));
        if (j.questions?.length)
          setQuestions(
            j.questions.map((q) => ({
              type: q.type as QuestionInput["type"],
              prompt: q.prompt,
              options: Array.isArray(q.options) ? q.options.map(String) : undefined,
              isDealBreaker: q.isDealBreaker,
              expectedAnswer: q.expectedAnswer ?? undefined,
            })),
          );
      },
      (e) => setError(errorText(e)),
    ).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startId]);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await job();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // ---- step saves ----
  const place = city || district || province;
  const saveStep1 = () =>
    run(async () => {
      const body: Record<string, unknown> = {
        title: f.title.trim(),
        employmentType: f.employmentType,
        workplaceType: f.workplaceType,
        islandWide: f.islandWide,
        ...(f.jobFunctionId ? { jobFunctionId: f.jobFunctionId } : {}),
        ...(f.industryId ? { industryId: f.industryId } : {}),
        ...(place && !f.islandWide ? { locationIds: [place] } : {}),
      };
      const j = jobId ? await patchJob(companyId, jobId, body) : await createJobDraft(companyId, body);
      setJobId(j.id);
      absorb(j);
      setStep(2);
    });

  const saveStep2 = () =>
    run(async () => {
      const min = cents(f.salaryMin);
      const max = cents(f.salaryMax);
      if (!(min > 0 && max >= min)) throw new Error("Enter the salary range per month. The maximum must not be below the minimum.");
      const j = await patchJob(companyId, jobId!, {
        description: toHtml(f.description),
        requirements: reqs.filter((r) => r.text.trim()).map((r) => ({ text: r.text.trim(), kind: "OTHER", isRequired: r.isRequired })),
        salaryMin: min,
        salaryMax: max,
        salaryCurrency: "LKR",
      });
      absorb(j);
      setStep(3);
    });

  const saveStep3 = () =>
    run(async () => {
      const list = f.applyMethod === "CV" ? [] : questions;
      for (const [i, q] of list.entries()) {
        if (!q.prompt.trim()) throw new Error(`Question ${i + 1} is empty.`);
        if (needsOptions(q.type) && (q.options ?? []).filter(Boolean).length < 2) throw new Error(`Question ${i + 1} needs at least two options.`);
      }
      const j = await patchJob(companyId, jobId!, {
        applyMethod: f.applyMethod,
        questions: list.map((q) => ({
          type: q.type,
          prompt: q.prompt.trim(),
          ...(needsOptions(q.type) ? { options: (q.options ?? []).map((o) => o.trim()).filter(Boolean) } : {}),
          isDealBreaker: !!q.isDealBreaker && !!q.expectedAnswer,
          ...(q.isDealBreaker && q.expectedAnswer ? { expectedAnswer: q.expectedAnswer } : {}),
        })),
        closingDate: f.closingDate ? `${f.closingDate}T18:29:59.000Z` : null, // end of that day in Sri Lanka
        replyWithinDays: Number(f.replyWithinDays) || null,
      });
      absorb(j);
      setStep(4);
    });

  const askAi = async () => {
    setAiBusy(true);
    setError("");
    try {
      const { suggestions } = await suggestQuestions(companyId, jobId!);
      setQuestions((q) => [...q, ...suggestions].slice(0, 10));
    } catch (e) {
      if (e instanceof ApiError && e.code === "AI_UNAVAILABLE") setAiOff(true);
      else setError(errorText(e));
    } finally {
      setAiBusy(false);
    }
  };

  if (loading) return <p className="px-4 py-16 text-center text-xs text-muted-foreground">Loading your draft…</p>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <h1 className="text-[22px] font-semibold tracking-tight">{startId ? "Continue your vacancy" : "Post a vacancy"}</h1>
      <ol className="mt-3 flex flex-wrap gap-2 text-[11px]">
        {STEPS.map((s, i) => (
          <li key={s}>
            <Badge tone={i + 1 === step ? "primary" : i + 1 < step ? "success" : "muted"}>
              {i + 1}. {s}
            </Badge>
          </li>
        ))}
      </ol>

      <Card className="mt-4 space-y-3 p-4 sm:p-5">
        {error && <Alert tone="destructive">{error}</Alert>}

        {step === 1 && (
          <>
            <Field label="Job title" required>
              <Input value={f.title} maxLength={150} onChange={(e) => set("title", e.target.value)} placeholder="Warehouse Supervisor" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Job type" required>
                <Select value={f.employmentType} onChange={(e) => set("employmentType", e.target.value)}>
                  {TYPES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Where you work" required>
                <Select value={f.workplaceType} onChange={(e) => set("workplaceType", e.target.value)}>
                  {WORKPLACES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Job function">
                <Select value={f.jobFunctionId} onChange={(e) => set("jobFunctionId", e.target.value)}>
                  <option value="">Choose…</option>
                  {(ref?.jobFunctions ?? []).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Industry">
                <Select value={f.industryId} onChange={(e) => set("industryId", e.target.value)}>
                  <option value="">Choose…</option>
                  {(ref?.industries ?? []).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={f.islandWide} onChange={(e) => set("islandWide", e.target.checked)} /> Island Wide (any place in Sri Lanka)
            </label>
            {!f.islandWide && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Province">
                  <Select value={province} onChange={(e) => setProvince(e.target.value)}>
                    <option value="">Choose…</option>
                    {(ref?.provinces ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="District">
                  <Select value={district} disabled={!province} onChange={(e) => setDistrict(e.target.value)}>
                    <option value="">Choose…</option>
                    {districts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="City">
                  <Select value={city} disabled={!district} onChange={(e) => setCity(e.target.value)}>
                    <option value="">Choose…</option>
                    {cities.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
            {placeName && !place && !f.islandWide && <p className="text-[11px] text-muted-foreground">Saved place: {placeName}. Choose another to change it.</p>}
            <div className="flex justify-end">
              <Button disabled={busy || f.title.trim().length < 3} onClick={saveStep1}>
                {busy ? "Saving…" : "Save and continue"}
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="About the role" required hint="Describe the work, the team and what you offer. Plain text is fine.">
              <Textarea rows={7} value={f.description} maxLength={20000} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="space-y-2">
              <p className="text-xs font-medium">Requirements</p>
              {reqs.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={r.text}
                    maxLength={300}
                    placeholder="For example: 2 years in warehouse work"
                    onChange={(e) => setReqs((a) => a.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
                  />
                  <label className="flex shrink-0 items-center gap-1 text-[11px]">
                    <input type="checkbox" checked={r.isRequired} onChange={(e) => setReqs((a) => a.map((x, j) => (j === i ? { ...x, isRequired: e.target.checked } : x)))} /> Must have
                  </label>
                  <Button size="sm" variant="ghost" aria-label="Remove requirement" onClick={() => setReqs((a) => a.filter((_, j) => j !== i))}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => setReqs((a) => [...a, { text: "", isRequired: false }])}>
                <Plus className="h-3.5 w-3.5" /> Add requirement
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Salary from (LKR per month)" required>
                <Input type="number" min={1} value={f.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} />
              </Field>
              <Field label="Salary to (LKR per month)" required>
                <Input type="number" min={1} value={f.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} />
              </Field>
            </div>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button disabled={busy || f.description.trim().length < 10 || !reqs.some((r) => r.text.trim())} onClick={saveStep2}>
                {busy ? "Saving…" : "Save and continue"}
              </Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <Field label="How do people apply?" required>
              <Select value={f.applyMethod} onChange={(e) => set("applyMethod", e.target.value)}>
                <option value="CV">With their CV</option>
                <option value="QUESTIONS">By answering your questions</option>
                <option value="BOTH">CV and questions</option>
              </Select>
            </Field>
            {f.applyMethod !== "CV" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium">Screening questions (up to 10)</p>
                  {!aiOff && (
                    <Button size="sm" variant="outline" disabled={aiBusy || questions.length >= 10} onClick={askAi}>
                      <Sparkles className="h-3.5 w-3.5" /> {aiBusy ? "Thinking…" : "Suggest questions"}
                    </Button>
                  )}
                </div>
                {aiOff && <p className="text-[11px] text-muted-foreground">Suggestions are not available right now. Write your own questions below.</p>}
                {questions.map((q, i) => (
                  <div key={i} className="space-y-2 rounded-md border border-border p-3">
                    <div className="flex gap-2">
                      <Select className="w-40 shrink-0" value={q.type} onChange={(e) => setQuestions((a) => a.map((x, j) => (j === i ? { ...x, type: e.target.value as QuestionInput["type"] } : x)))}>
                        {QTYPES.map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </Select>
                      <Input value={q.prompt} maxLength={300} placeholder="Your question" onChange={(e) => setQuestions((a) => a.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)))} />
                      <Button size="sm" variant="ghost" aria-label="Remove question" onClick={() => setQuestions((a) => a.filter((_, j) => j !== i))}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    {needsOptions(q.type) && (
                      <Textarea
                        rows={3}
                        placeholder="One option per line"
                        value={optionText[i] ?? (q.options ?? []).join("\n")}
                        onChange={(e) => {
                          setOptionText((o) => ({ ...o, [i]: e.target.value }));
                          setQuestions((a) => a.map((x, j) => (j === i ? { ...x, options: e.target.value.split("\n") } : x)));
                        }}
                      />
                    )}
                    <label className="flex flex-wrap items-center gap-2 text-[11px]">
                      <input type="checkbox" checked={!!q.isDealBreaker} onChange={(e) => setQuestions((a) => a.map((x, j) => (j === i ? { ...x, isDealBreaker: e.target.checked } : x)))} />
                      Flag answers that miss the answer I expect (nobody is rejected automatically)
                      {q.isDealBreaker && (
                        <Input className="h-7 w-40" placeholder="Expected answer" value={q.expectedAnswer ?? ""} onChange={(e) => setQuestions((a) => a.map((x, j) => (j === i ? { ...x, expectedAnswer: e.target.value } : x)))} />
                      )}
                    </label>
                  </div>
                ))}
                <Button size="sm" variant="outline" disabled={questions.length >= 10} onClick={() => setQuestions((a) => [...a, { type: "YES_NO", prompt: "" }])}>
                  <Plus className="h-3.5 w-3.5" /> Add question
                </Button>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Closing date" required>
                <Input type="date" value={f.closingDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => set("closingDate", e.target.value)} />
              </Field>
              <Field label="We reply within (days)" required hint="Candidates see this promise on the job.">
                <Input type="number" min={1} max={90} value={f.replyWithinDays} onChange={(e) => set("replyWithinDays", e.target.value)} />
              </Field>
            </div>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button disabled={busy || !f.closingDate || !Number(f.replyWithinDays)} onClick={saveStep3}>
                {busy ? "Saving…" : "Save and preview"}
              </Button>
            </div>
          </>
        )}

        {step === 4 && jobId && (
          <Pay
            companyId={companyId}
            jobId={jobId}
            status={status}
            setStatus={setStatus}
            missing={missing}
            email={user?.email ?? ""}
            summary={f}
            question={questions.length}
            onBack={() => setStep(3)}
            onLater={() => router.push("/employer/jobs")}
          />
        )}
      </Card>
    </div>
  );
}

type Summary = { title: string; employmentType: string; workplaceType: string; salaryMin: string; salaryMax: string; closingDate: string; replyWithinDays: string; applyMethod: string };

/** Step 4: the preview, the price from GET /pricing, and the pay step. */
function Pay({
  companyId,
  jobId,
  status,
  setStatus,
  missing,
  email,
  summary,
  question,
  onBack,
  onLater,
}: {
  companyId: string;
  jobId: string;
  status: string;
  setStatus: (s: string) => void;
  missing: string[];
  email: string;
  summary: Summary;
  question: number;
  onBack: () => void;
  onLater: () => void;
}) {
  const [packages, setPackages] = React.useState<Package[] | null>(null);
  const [code, setCode] = React.useState("");
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [billing, setBilling] = React.useState(email);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [invoice, setInvoice] = React.useState(false);
  const [closesEarly, setClosesEarly] = React.useState<number | boolean>(false); // the paid days
  const [shortRun, setShortRun] = React.useState(false);

  React.useEffect(() => {
    getPackages().then(
      (p) => {
        const priced = p.packages.filter((x) => x.price);
        setPackages(priced);
        setCode(priced[0]?.code ?? "");
      },
      (e) => setError(errorText(e)),
    );
  }, []);
  React.useEffect(() => {
    if (!code) return;
    setQuote(null);
    getQuote(code).then(setQuote, (e) => setError(errorText(e)));
  }, [code]);

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      if (status !== "AWAITING_PAYMENT") {
        const j = await submitJob(companyId, jobId); // DRAFT -> AWAITING_PAYMENT: holds the place until paid
        setStatus(j.status);
      }
      const { checkout } = await createOrder(companyId, { packageCode: code, jobId, billingEmail: billing.trim(), acceptShorterRun: shortRun });
      goToCheckout(checkout);
    } catch (e) {
      if (e instanceof ApiError && e.code === "PAYMENTS_NOT_CONFIGURED") {
        setStatus("AWAITING_PAYMENT");
        setInvoice(true);
      } else {
        if (e instanceof ApiError && e.code === "CLOSING_DATE_BEFORE_PAID_DAYS") setClosesEarly((e.details as { jobDays?: number })?.jobDays ?? true);
        setError(errorText(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const editAgain = async () => {
    setBusy(true);
    try {
      const j = await cancelCheckout(companyId, jobId);
      setStatus(j.status);
      setInvoice(false);
      onBack();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const total = quote ? money(quote.total) : "…";
  return (
    <>
      {error && <Alert tone="destructive">{error}</Alert>}
      <div className="space-y-1 rounded-md bg-muted/50 p-3 text-xs">
        <p className="text-sm font-semibold">{summary.title}</p>
        <p className="text-muted-foreground">
          {summary.employmentType.replace("_", " ").toLowerCase()} · {summary.workplaceType.toLowerCase()} · LKR {Number(summary.salaryMin).toLocaleString()} to {Number(summary.salaryMax).toLocaleString()} a month
        </p>
        <p className="text-muted-foreground">
          Closes {summary.closingDate} · reply within {summary.replyWithinDays} days · apply {summary.applyMethod === "CV" ? "with a CV" : summary.applyMethod === "QUESTIONS" ? "by questions" : "with CV and questions"}
          {summary.applyMethod !== "CV" ? ` (${question} question${question === 1 ? "" : "s"})` : ""}
        </p>
      </div>

      {missing.length > 0 && (
        <Alert tone="warning" title="Still to fill in before you can pay">
          {missing.map((m) => FIELD_LABEL[m] ?? m).join(", ")}. Go back and add them.
        </Alert>
      )}

      {invoice ? (
        <div className="space-y-3">
          <Alert tone="info" title="Your vacancy is saved and waiting for payment">
            Online payment is not connected on this demo yet, so the job cannot go live here. This is the invoice it would send.
          </Alert>
          <InvoiceTable quote={quote} total={total} />
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" disabled={busy} onClick={editAgain}>
              Edit the vacancy again
            </Button>
            <Link href="/employer/jobs" className={buttonClass("primary", "md")}>
              <CheckCircle2 className="h-4 w-4" /> See my jobs
            </Link>
          </div>
        </div>
      ) : (
        <>
          {packages && packages.length === 0 && <Alert tone="warning">No packages are available yet. Please contact us.</Alert>}
          <Field label="Package">
            <Select
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setClosesEarly(false); // another package means other days: ask again
                setShortRun(false);
                setError("");
              }}
              disabled={!packages}
            >
              {(packages ?? []).map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} ({money(p.price)})
                </option>
              ))}
            </Select>
          </Field>
          <InvoiceTable quote={quote} total={total} />
          <Field label="Send the invoice to" required>
            <Input type="email" value={billing} onChange={(e) => setBilling(e.target.value)} />
          </Field>
          <p className="text-[11px] text-muted-foreground">Every new job is checked before it goes live. If we need to look closer, we will tell you.</p>
          {closesEarly && (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={shortRun} onChange={(e) => setShortRun(e.target.checked)} />
              Run less than {typeof closesEarly === "number" ? `${closesEarly} days` : "the paid days"}, until {summary.closingDate}. The price stays the same.
            </label>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              {status === "AWAITING_PAYMENT" ? (
                <Button variant="ghost" disabled={busy} onClick={editAgain}>
                  Edit the vacancy again
                </Button>
              ) : (
                <Button variant="ghost" onClick={onBack}>
                  Back
                </Button>
              )}
              <Button variant="outline" onClick={onLater}>
                Save and pay later
              </Button>
            </div>
            <Button disabled={busy || !quote || !billing.includes("@") || missing.length > 0} onClick={pay}>
              {busy ? "Working…" : `Pay ${total} and publish`}
            </Button>
          </div>
        </>
      )}
    </>
  );
}

function InvoiceTable({ quote, total }: { quote: Quote | null; total: string }) {
  if (!quote) return <p className="text-xs text-muted-foreground">Working out the price…</p>;
  return (
    <div className="rounded-md border border-border text-xs">
      {quote.lines.map((l, i) => (
        <div key={i} className="flex justify-between border-b border-border/60 px-3 py-2">
          <span>{l.name}</span>
          <span>{money({ amount: l.amount, currency: l.currency })}</span>
        </div>
      ))}
      <div className="flex justify-between px-3 py-2">
        <span className="text-muted-foreground">Subtotal</span>
        <span>{money(quote.subtotal)}</span>
      </div>
      {quote.taxes.map((t, i) => (
        <div key={i} className="flex justify-between px-3 py-2">
          <span className="text-muted-foreground">{t.name}</span>
          <span>{money({ amount: t.amount, currency: t.currency })}</span>
        </div>
      ))}
      <div className="flex justify-between border-t border-border px-3 py-2 font-semibold">
        <span>Total</span>
        <span>{total}</span>
      </div>
    </div>
  );
}
