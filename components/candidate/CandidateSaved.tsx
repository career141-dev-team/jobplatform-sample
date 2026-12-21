"use client";

import Link from "next/link";
import * as React from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { SavedJob, errorText, listSavedJobs, unsaveJob } from "@/lib/candidate";
import { Alert, Badge, Button, Card, EmptyState, buttonClass, useToast } from "@/components/shared/ui";

export function CandidateSaved(_props: { candidate?: unknown }) {
  const { toast } = useToast();
  const [rows, setRows] = React.useState<SavedJob[] | null>(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    listSavedJobs().then((p) => setRows(p.items), (e) => setError(errorText(e)));
  }, []);

  const remove = async (id: string) => {
    try {
      await unsaveJob(id);
      setRows((r) => r?.filter((x) => x.job.id !== id) ?? null);
      toast("Removed from saved jobs", "info");
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-1">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Saved jobs</h1>
        <p className="text-xs text-muted-foreground">Keep a shortlist to review later. Closed jobs stay here with their status.</p>
      </div>
      {error && <Alert tone="destructive">{error}</Alert>}
      {!error && rows === null && <p className="py-10 text-center text-xs text-muted-foreground">Loading…</p>}
      {rows && rows.length === 0 && (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Open a job and press Save."
          action={<Link href="/candidate/jobs" className={buttonClass("primary", "md")}>Find jobs</Link>}
        />
      )}
      <div className="grid gap-2.5 lg:grid-cols-2">
        {rows?.map(({ job, savedAt }) => (
          <Card key={job.id} className="flex items-start justify-between gap-2 p-3.5">
            <div className="min-w-0">
              <Link href={`/candidate/jobs/${job.id}`} className="block truncate text-sm font-semibold hover:text-primary">
                {job.title}
              </Link>
              <p className="text-xs text-muted-foreground">{job.company.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                {job.status !== "LIVE" && <Badge tone="muted">{job.status.toLowerCase()}</Badge>}
                {job.closingDate && <span>Closes {formatDate(job.closingDate)}</span>}
                <span>· saved {formatDate(savedAt)}</span>
              </div>
            </div>
            <Button size="sm" variant="ghost" aria-label="Remove from saved jobs" onClick={() => remove(job.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
