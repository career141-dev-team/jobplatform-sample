"use client";

import * as React from "react";
import { CheckCircle2, Download, Eye, Mail, XCircle } from "lucide-react";
import { saveFile } from "@/lib/api";
import { errorText } from "@/lib/candidate";
import {
  Applicant,
  ApplicantDetail,
  cvLink,
  getApplicant,
  listApplicants,
  listCompanyJobs,
  revealContact,
  setApplicantState,
  startConversation,
} from "@/lib/employer";
import { useLoad } from "@/lib/public";
import { timeAgo } from "@/lib/utils";
import { Alert, Badge, Button, Card, EmptyState, Select, Textarea, useToast } from "@/components/shared/ui";

const STATE: Record<Applicant["state"], { label: string; tone: "info" | "success" | "muted" }> = {
  UNREAD: { label: "New", tone: "info" },
  REVIEWED: { label: "Reviewed", tone: "success" },
  NOT_SUITABLE: { label: "Not suitable", tone: "muted" },
};
const FILTERS: [string, string][] = [
  ["", "All"],
  ["UNREAD", "New"],
  ["REVIEWED", "Reviewed"],
  ["NOT_SUITABLE", "Not suitable"],
];
const salary = (n: number | null) => (n ? `LKR ${(n / 100).toLocaleString()}` : "Not given");
/** The frozen profile is free-form JSON: show only plain text and number values. */
const profileLines = (p: Record<string, unknown> | null) =>
  Object.entries(p ?? {}).filter(([, v]) => (typeof v === "string" && v) || typeof v === "number");

/** Applicants of one job on the real API: open the CV, mark Reviewed or Not suitable, message. */
export function Applicants({ companyId }: { companyId: string }) {
  const jobs = useLoad(() => listCompanyJobs(companyId, ""), [companyId]);
  const withApplicants = (jobs.data?.items ?? []).filter((j) => !["DRAFT", "AWAITING_PAYMENT"].includes(j.status));
  const [jobId, setJobId] = React.useState("");
  const [filter, setFilter] = React.useState("");
  const [tick, setTick] = React.useState(0);
  const [openId, setOpenId] = React.useState("");
  const job = jobId || withApplicants[0]?.id || "";
  const list = useLoad(() => (job ? listApplicants(companyId, job, filter) : Promise.resolve(null)), [companyId, job, filter, tick]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Applications</h1>
      <p className="mb-3 text-xs text-muted-foreground">People who applied to your jobs. Opening a profile marks it Reviewed and tells the candidate their CV was seen.</p>
      {jobs.error && <Alert tone="destructive">{jobs.error}</Alert>}
      {jobs.data && withApplicants.length === 0 && (
        <EmptyState title="No live jobs yet" description="Applicants appear here once a job is live. Jobs waiting for payment have none." />
      )}
      {withApplicants.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <Select className="max-w-xs" value={job} onChange={(e) => (setJobId(e.target.value), setOpenId(""))} aria-label="Job">
            {withApplicants.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </Select>
          <Select className="max-w-[10rem]" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show">
            {FILTERS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
      )}
      {list.error && <Alert tone="destructive">{list.error}</Alert>}
      {list.data && list.data.items.length === 0 && <EmptyState title="Nobody here yet" description="No applicants match this view." />}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="grid content-start gap-2">
          {list.data?.items.map((a) => (
            <button key={a.id} onClick={() => setOpenId(a.id)} className={`rounded-lg border p-3 text-left text-xs ${openId === a.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{a.fullName ?? "Candidate"}</span>
                <Badge tone={STATE[a.state].tone}>{STATE[a.state].label}</Badge>
              </div>
              <p className="truncate text-muted-foreground">{a.headline ?? "No headline"}</p>
              <p className="text-muted-foreground">
                {a.location ?? "Location not given"} · applied {a.submittedAt ? timeAgo(a.submittedAt) : ""}
              </p>
            </button>
          ))}
        </div>
        {openId && job && <Detail key={openId} row={list.data?.items.find((a) => a.id === openId)} companyId={companyId} jobId={job} id={openId} onChanged={() => setTick((t) => t + 1)} />}
      </div>
    </div>
  );
}

function Detail({ row, companyId, jobId, id, onChanged }: { row?: Applicant; companyId: string; jobId: string; id: string; onChanged: () => void }) {
  const { toast } = useToast();
  const [d, setD] = React.useState<ApplicantDetail | null>(null);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [contact, setContact] = React.useState<{ email: string | null; phone: string | null } | null>(null);
  const [text, setText] = React.useState("");

  // Opening is a deliberate click: the API marks the applicant Reviewed and tells the candidate their CV was seen.
  const view = () =>
    getApplicant(companyId, jobId, id).then(
      (x) => (setD(x), onChanged()),
      (e) => setError(errorText(e)),
    );

  const act = async (job: () => Promise<void>) => {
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
  const mark = (state: Applicant["state"]) =>
    act(async () => {
      const a = await setApplicantState(companyId, jobId, id, state);
      setD((x) => (x ? { ...x, state: a.state, status: a.status } : x));
      onChanged();
      toast(state === "NOT_SUITABLE" ? "Marked not suitable. The candidate is told once." : "Marked reviewed", "success");
    });
  const send = () =>
    act(async () => {
      await startConversation(companyId, id, text.trim());
      setText("");
      toast("Message sent. Find the conversation under Messages.", "success");
    });

  if (!d)
    return (
      <Card className="space-y-2 p-4 text-xs">
        {error && <Alert tone="destructive">{error}</Alert>}
        <p className="text-sm font-semibold">{row?.fullName ?? "Candidate"}</p>
        <p className="text-muted-foreground">Opening this profile marks it Reviewed and tells the candidate their CV was seen.</p>
        <Button size="sm" onClick={view}>
          View profile
        </Button>
      </Card>
    );
  return (
    <Card className="space-y-3 p-4">
      {error && <Alert tone="destructive">{error}</Alert>}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{d.fullName ?? "Candidate"}</h2>
          <p className="text-xs text-muted-foreground">{d.headline ?? ""}</p>
        </div>
        <Badge tone={STATE[d.state].tone}>{STATE[d.state].label}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {d.location ?? "Location not given"} · available: {d.availability?.replace(/_/g, " ").toLowerCase() ?? "not given"} · expects {salary(d.expectedSalary)} a month
      </p>

      <p className="text-[11px] text-muted-foreground">Downloading a CV or showing contact details can use your plan's allowance, and each use is logged.</p>
      <div className="flex flex-wrap gap-2">
        {d.hasCv && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const { url } = await cvLink(companyId, jobId, id);
                await saveFile(url, `${d.fullName ?? "candidate"}-cv`);
              })
            }
          >
            <Download className="h-3.5 w-3.5" /> Download CV
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          disabled={busy || !!contact}
          onClick={() =>
            act(async () => {
              setContact(await revealContact(companyId, jobId, id));
            })
          }
        >
          <Eye className="h-3.5 w-3.5" /> Show contact details
        </Button>
        <Button size="sm" variant="outline" disabled={busy || d.state === "REVIEWED"} onClick={() => mark("REVIEWED")}>
          <CheckCircle2 className="h-3.5 w-3.5" /> {d.state === "NOT_SUITABLE" ? "Take back" : "Mark reviewed"}
        </Button>
        <Button size="sm" variant="outline" disabled={busy || d.state === "NOT_SUITABLE"} onClick={() => mark("NOT_SUITABLE")}>
          <XCircle className="h-3.5 w-3.5" /> Not suitable
        </Button>
      </div>
      {contact && (
        <p className="rounded-md bg-muted/50 p-2 text-xs">
          {contact.email ?? "No email"} · {contact.phone ?? "No phone"}
        </p>
      )}

      {profileLines(d.profile).length > 0 && (
        <div className="rounded-md border border-border p-3 text-xs">
          <p className="mb-1 font-medium">Profile as sent</p>
          <dl className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
            {profileLines(d.profile).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-muted-foreground">{k.replace(/([A-Z])/g, " $1").toLowerCase()}</dt>
                <dd className="truncate">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {d.answers.length > 0 && (
        <div className="space-y-1.5 text-xs">
          <p className="font-medium">Screening answers</p>
          {d.answers.map((a) => (
            <div key={a.questionId} className="rounded-md border border-border p-2">
              <p className="text-muted-foreground">{a.prompt}</p>
              <p>
                {String(a.answer)}
                {a.dealBreaker && a.meetsExpected === false && <Badge tone="warning" className="ml-2">Differs from expected. Your call.</Badge>}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2 border-t border-border pt-3">
        <p className="flex items-center gap-1 text-xs font-medium">
          <Mail className="h-3.5 w-3.5" /> Message {d.fullName ?? "the candidate"}
        </p>
        <Textarea rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a short, clear message" />
        <div className="flex justify-end">
          <Button size="sm" disabled={busy || !text.trim()} onClick={send}>
            Send message
          </Button>
        </div>
      </div>
    </Card>
  );
}
