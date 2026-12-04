"use client";

import Link from "next/link";
import * as React from "react";
import { AlertTriangle, Check, FileWarning, History, Search, UserRound, Users } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate } from "@/types";
import { formatDate, formatDateTime } from "@/lib/utils";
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
  Input,
  LinkButton,
  Modal,
  Select,
  Tabs,
  useToast,
} from "@/components/shared/ui";

export function AdminCandidates() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("profiles");
  const [search, setSearch] = React.useState("");
  const [detailId, setDetailId] = React.useState<string | null>(null);
  const detail = store.candidates.find((c) => c.id === detailId);

  const candidates = store.candidates.filter((c) => {
    if (!search) return true;
    return `${c.name} ${c.email} ${c.headline} ${c.skills.join(" ")}`.toLowerCase().includes(search.toLowerCase());
  });
  const openConflicts = store.cvConflicts.filter((c) => c.status === "Open");

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Candidates & data quality</h1>
        <p className="text-xs text-muted-foreground">
          Resolve CV identity conflicts with change history, review visibility and handle account requests. Support cannot browse all
          CVs by default.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "profiles", label: "Candidate profiles", count: store.candidates.length },
          { id: "conflicts", label: "CV identity conflicts", count: openConflicts.length },
          { id: "requests", label: "Account requests", count: store.tickets.filter((t) => t.category === "Account" && t.status !== "Resolved").length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "profiles" && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Candidates</CardTitle>
            <div className="relative w-full sm:w-[240px]">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or skill" className="h-8 pl-8 text-xs" />
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Candidate</th>
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 font-medium">Experience</th>
                  <th className="px-3 py-2 font-medium">Visibility</th>
                  <th className="px-3 py-2 font-medium">Applications</th>
                  <th className="px-3 py-2 font-medium">Profile updated</th>
                  <th className="px-3 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {candidates.map((candidate) => (
                  <tr key={candidate.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2">
                      <p className="font-medium">{candidate.name}</p>
                      <p className="text-[11px] text-muted-foreground">{candidate.headline}</p>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{candidate.city}, {candidate.district}</td>
                    <td className="px-3 py-2">{candidate.yearsExperience} yrs</td>
                    <td className="px-3 py-2">
                      <Select
                        value={candidate.visibility}
                        onChange={(e) => {
                          store.setCandidateVisibility(candidate.id, e.target.value as Candidate["visibility"]);
                          toast(`${candidate.name} is now ${e.target.value.toLowerCase()}.`, "info");
                        }}
                        className="h-7 w-[108px] text-[11px]"
                        aria-label={`Visibility for ${candidate.name}`}
                      >
                        <option>Searchable</option>
                        <option>Private</option>
                      </Select>
                    </td>
                    <td className="px-3 py-2">{store.applications.filter((a) => a.candidateId === candidate.id).length}</td>
                    <td className="px-3 py-2 text-muted-foreground">{formatDate(candidate.profileUpdatedAt)}</td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="outline" onClick={() => setDetailId(candidate.id)}>
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {candidates.length === 0 && <EmptyState icon={Users} title="No candidates match" />}
        </Card>
      )}

      {tab === "conflicts" && (
        <div className="space-y-3">
          <Alert tone="warning" title="Same name, different data">
            Resolve conflicts by preserving the existing identity, reviewing the proposed change and recording the source. Change
            history is kept for every decision.
          </Alert>
          {store.cvConflicts.map((conflict) => (
            <Card key={conflict.id}>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold">
                      <FileWarning className="h-3.5 w-3.5 text-warning" /> {conflict.candidateName} · {conflict.field}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Detected {formatDateTime(conflict.detectedAt)} · source: {conflict.source}
                    </p>
                  </div>
                  <Badge tone={conflict.status === "Open" ? "warning" : "success"}>{conflict.status}</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-md border border-border p-2">
                    <p className="text-[11px] tracking-wide text-muted-foreground">Existing identity</p>
                    <p className="mt-0.5 text-xs font-medium">{conflict.existingValue}</p>
                  </div>
                  <div className="rounded-md border border-warning/30 bg-warning-soft/30 p-2">
                    <p className="text-[11px] tracking-wide text-muted-foreground">Proposed change</p>
                    <p className="mt-0.5 text-xs font-medium">{conflict.proposedValue}</p>
                  </div>
                </div>
                {conflict.status === "Open" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        store.resolveCvConflict(conflict.id, "keep");
                        toast("Existing identity preserved. Change history recorded.", "success");
                      }}
                    >
                      <Check className="h-3 w-3" /> Keep existing
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        store.resolveCvConflict(conflict.id, "accept");
                        toast("Proposed value accepted and source recorded.", "success");
                      }}
                    >
                      Accept proposed
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[11px] text-success">
                    <Check className="h-3 w-3" /> Resolved — history retained
                  </div>
                )}
                <details className="text-[11px] text-muted-foreground">
                  <summary className="flex cursor-pointer items-center gap-1 font-medium">
                    <History className="h-3 w-3" /> Change history ({conflict.history.length})
                  </summary>
                  <ul className="mt-1 space-y-1 pl-4">
                    {conflict.history.map((h, i) => (
                      <li key={i} className="list-disc">{h.note} · {formatDateTime(h.at)}</li>
                    ))}
                  </ul>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-2">
          {store.tickets.filter((t) => t.category === "Account").map((ticket) => (
            <Card key={ticket.id} className="p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold">{ticket.subject}</p>
                  <p className="text-[11px] text-muted-foreground">{ticket.requester} · {formatDate(ticket.createdAt)}</p>
                </div>
                <Badge tone={ticket.status === "Resolved" ? "success" : "warning"}>{ticket.status}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{ticket.messages[0]?.body}</p>
              {ticket.resolution && <p className="mt-1 rounded bg-success-soft/40 p-1.5 text-[11px]">Resolution: {ticket.resolution}</p>}
            </Card>
          ))}
          <Alert tone="info" title="Visibility requests">
            Candidates can switch searchability themselves in Profile. Admin support only intervenes on written request and records the
            change in the audit log.
          </Alert>
          <LinkButton href="/admin/support" variant="outline" size="sm">
            Open support queue
          </LinkButton>
        </div>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? "Candidate"}
        description={detail?.headline}
        size="lg"
        footer={<Button variant="outline" onClick={() => setDetailId(null)}>Close</Button>}
      >
        {detail && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="muted">{detail.visibility}</Badge>
              <Badge tone="muted">{detail.yearsExperience} years</Badge>
              <Badge tone="muted">{detail.availability}</Badge>
              {detail.collectionFlags.map((f) => (
                <Badge key={f} tone="primary">{f}</Badge>
              ))}
              {detail.extractionPending && <Badge tone="warning">Extraction review pending</Badge>}
            </div>
            <p className="leading-relaxed text-muted-foreground">{detail.summary}</p>
            <div className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2">
              <p><span className="text-muted-foreground">Email:</span> {detail.email}</p>
              <p><span className="text-muted-foreground">Phone:</span> {detail.phone}</p>
              <p><span className="text-muted-foreground">Location:</span> {detail.city}, {detail.district}</p>
              <p><span className="text-muted-foreground">Updated:</span> {formatDate(detail.profileUpdatedAt)}</p>
            </div>
            <div>
              <p className="mb-1 font-semibold">Applications ({store.applications.filter((a) => a.candidateId === detail.id).length})</p>
              {store.applications.filter((a) => a.candidateId === detail.id).map((app) => {
                const job = store.jobs.find((j) => j.id === app.jobId);
                return (
                  <Link key={app.id} href={`/jobs/${app.jobId}`} className="block border-b border-border/60 py-1 hover:text-primary">
                    {job?.title} · {app.stage} · submitted {formatDate(app.submittedAt)}
                  </Link>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1">
              {detail.skills.map((s) => <Badge key={s} tone="muted">{s}</Badge>)}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  store.setCandidateVisibility(detail.id, detail.visibility === "Searchable" ? "Private" : "Searchable");
                  toast(`Visibility changed to ${detail.visibility === "Searchable" ? "Private" : "Searchable"}.`, "info");
                }}
              >
                Toggle visibility
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  store.logAdminAction("Candidate account reviewed", detail.name, "Profile reviewed; no data conflict outstanding.");
                  toast("Review recorded in the audit log.", "info");
                }}
              >
                Record review
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
