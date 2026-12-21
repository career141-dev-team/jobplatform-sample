"use client";

import * as React from "react";
import { Users } from "lucide-react";
import { CvConflict, listCvConflicts, resolveCvConflict, scanCvConflicts } from "@/lib/admin";
import { errorText } from "@/lib/candidate";
import { useLoad } from "@/lib/public";
import { formatDate } from "@/lib/utils";
import { Alert, Badge, Button, Card, EmptyState, Field, Modal, Tabs, Textarea, useToast } from "@/components/shared/ui";

const KIND = (k: string) => k.toLowerCase().replace(/_/g, " ");

/** Duplicate CVs: pairs of accounts that may be one person. Moderation decides, with a reason. */
export function AdminCandidates() {
  const { toast } = useToast();
  const [status, setStatus] = React.useState("OPEN");
  const [version, setVersion] = React.useState(0);
  const [open, setOpen] = React.useState<CvConflict | null>(null);
  const [scanning, setScanning] = React.useState(false);
  const list = useLoad(() => listCvConflicts(status), [status, version]);

  const scan = async () => {
    setScanning(true);
    try {
      const r = await scanCvConflicts();
      toast(`Scan finished: ${r.created} new pair${r.created === 1 ? "" : "s"} found.`);
      setVersion((v) => v + 1);
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Duplicate CVs</h1>
          <p className="text-xs text-muted-foreground">Two accounts with the same CV file or the same CV text. Email addresses are masked. Accounts are not merged here.</p>
        </div>
        <Button variant="outline" onClick={scan} disabled={scanning}>
          {scanning ? "Scanning…" : "Scan for duplicates now"}
        </Button>
      </div>
      <Tabs
        tabs={[
          { id: "OPEN", label: "Open" },
          { id: "SAME_PERSON", label: "Same person" },
          { id: "DIFFERENT_PEOPLE", label: "Different people" },
        ]}
        value={status}
        onChange={setStatus}
        className="mb-3"
      />
      {list.error && <Alert tone="destructive">{list.error}</Alert>}
      {list.loading && <p className="text-xs text-muted-foreground">Loading…</p>}
      {list.data && list.data.items.length === 0 && (
        <Card>
          <EmptyState icon={Users} title="Nothing here" description={status === "OPEN" ? "No duplicate CVs are waiting. Press Scan to look again." : "No decided pairs yet."} />
        </Card>
      )}
      <div className="grid gap-2">
        {list.data?.items.map((c) => (
          <Card key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="min-w-0 text-xs">
              <Badge tone="warning">{KIND(c.kind)}</Badge>
              {c.users.map((u) => (
                <p key={u.id} className="mt-1">
                  <span className="font-semibold">{u.fullName ?? "No name"}</span> · {u.email ?? "no email"} · joined {formatDate(u.createdAt)}
                </p>
              ))}
              {c.note && <p className="mt-1 text-muted-foreground">Decision note: {c.note}</p>}
            </div>
            {c.status === "OPEN" ? (
              <Button size="sm" onClick={() => setOpen(c)}>
                Decide
              </Button>
            ) : (
              <Badge tone="muted">{KIND(c.status)}</Badge>
            )}
          </Card>
        ))}
      </div>
      {open && (
        <Resolve
          conflict={open}
          onClose={() => setOpen(null)}
          onDone={() => {
            toast("Decision saved.");
            setOpen(null);
            setVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function Resolve({ conflict, onClose, onDone }: { conflict: CvConflict; onClose: () => void; onDone: () => void }) {
  const [decision, setDecision] = React.useState<"SAME_PERSON" | "DIFFERENT_PEOPLE">("DIFFERENT_PEOPLE");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await resolveCvConflict(conflict.id, decision, reason.trim());
      onDone();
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
      title="Are these the same person?"
      description="You decide once. Say why: it is kept in the audit log."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy || reason.trim().length < 5}>
            {busy ? "Saving…" : "Save decision"}
          </Button>
        </>
      }
    >
      {conflict.users.map((u) => (
        <p key={u.id} className="text-xs">
          <span className="font-semibold">{u.fullName ?? "No name"}</span> · {u.email ?? "no email"}
        </p>
      ))}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {(["DIFFERENT_PEOPLE", "SAME_PERSON"] as const).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDecision(d)}
            className={`rounded-md border p-2 text-left text-xs font-semibold ${decision === d ? "border-primary bg-primary-soft/40" : "border-border"}`}
          >
            {d === "SAME_PERSON" ? "Same person" : "Different people"}
          </button>
        ))}
      </div>
      <Field label="Reason" hint="At least 5 characters." className="mt-3">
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
