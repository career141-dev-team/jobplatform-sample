"use client";

import Link from "next/link";
import * as React from "react";
import { Briefcase, Plus } from "lucide-react";
import { formatDate, timeAgo } from "@/lib/utils";
import { errorText } from "@/lib/candidate";
import { JobRow, listCompanyJobs } from "@/lib/employer";
import { Alert, Badge, Card, EmptyState, Tabs, buttonClass } from "@/components/shared/ui";

const TABS: { id: string; label: string }[] = [
  { id: "", label: "All" },
  { id: "LIVE", label: "Live" },
  { id: "DRAFT", label: "Drafts" },
  { id: "AWAITING_PAYMENT", label: "Awaiting payment" },
  { id: "PAUSED", label: "Paused" },
  { id: "CLOSED", label: "Closed" },
];
const LABEL: Record<string, string> = {
  DRAFT: "Draft",
  AWAITING_PAYMENT: "Awaiting payment",
  PENDING_REVIEW: "Being checked",
  NEEDS_CHANGES: "Changes needed",
  LIVE: "Live",
  PAUSED: "Paused",
  EXPIRED: "Expired",
  CLOSED: "Closed",
  REJECTED: "Removed",
};
const TONE: Record<string, "success" | "warning" | "muted" | "info" | "destructive"> = {
  LIVE: "success",
  AWAITING_PAYMENT: "warning",
  PENDING_REVIEW: "info",
  REJECTED: "destructive",
};

/** The company's own jobs and drafts, from the real API (GET /companies/{id}/jobs). */
export function MyJobs({ companyId }: { companyId: string }) {
  const [tab, setTab] = React.useState("");
  const [rows, setRows] = React.useState<JobRow[] | null>(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    setRows(null);
    setError("");
    listCompanyJobs(companyId, tab).then((p) => setRows(p.items), (e) => setError(errorText(e)));
  }, [companyId, tab]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">My jobs</h1>
          <p className="text-xs text-muted-foreground">Your vacancies and drafts, newest change first.</p>
        </div>
        <Link href="/employer/jobs/new" className={buttonClass("primary", "md")}>
          <Plus className="h-4 w-4" /> Post a vacancy
        </Link>
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} className="mb-3" />
      {error && <Alert tone="destructive">{error}</Alert>}
      {!error && rows === null && <p className="py-10 text-center text-xs text-muted-foreground">Loading…</p>}
      {rows && rows.length === 0 && (
        <EmptyState
          icon={Briefcase}
          title="No jobs here yet"
          description="Post your first vacancy. It takes about five minutes."
          action={<Link href="/employer/jobs/new" className={buttonClass("primary", "md")}>Post a vacancy</Link>}
        />
      )}
      <div className="grid gap-2.5">
        {rows?.map((j) => (
          <Card key={j.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{j.title}</p>
              <p className="text-xs text-muted-foreground">
                updated {timeAgo(j.updatedAt)}
                {j.closingDate ? ` · closes ${formatDate(j.closingDate)}` : ""}
                {!j.complete && j.status === "DRAFT" ? " · not complete yet" : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={TONE[j.status] ?? "muted"}>{LABEL[j.status] ?? j.status}</Badge>
              {(j.status === "DRAFT" || j.status === "AWAITING_PAYMENT") && (
                <Link href={`/employer/jobs/${j.id}`} className={buttonClass("outline", "sm")}>
                  {j.status === "DRAFT" ? "Continue" : "Pay or edit"}
                </Link>
              )}
              {j.status === "LIVE" && (
                <Link href={`/jobs/${j.id}`} className={buttonClass("outline", "sm")}>
                  View
                </Link>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
