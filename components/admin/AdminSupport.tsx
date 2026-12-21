"use client";

import * as React from "react";
import { LifeBuoy } from "lucide-react";
import { getTicket, listTickets, replyTicket, setTicketStatus, TicketStatus } from "@/lib/admin";
import { errorText } from "@/lib/candidate";
import { useLoad } from "@/lib/public";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { Alert, Badge, Button, Card, EmptyState, Select, Tabs, Textarea, useToast } from "@/components/shared/ui";

const STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED", "CLOSED"];
const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const tone = (s: TicketStatus) => (s === "RESOLVED" || s === "CLOSED" ? "success" : s === "OPEN" ? "warning" : "info");

/** Support tickets: read, answer the person (they get an email) or leave a note for staff, change the status. */
export function AdminSupport() {
  const [filter, setFilter] = React.useState("OPEN");
  const [version, setVersion] = React.useState(0);
  const [selected, setSelected] = React.useState<string | null>(null);
  const list = useLoad(() => listTickets(filter), [filter, version]);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Support</h1>
      <p className="mb-3 text-xs text-muted-foreground">Tickets from the contact form and from signed-in users. Support cannot browse CVs.</p>
      <Tabs
        tabs={[{ id: "OPEN", label: "Open" }, { id: "IN_PROGRESS", label: "In progress" }, { id: "WAITING_CUSTOMER", label: "Waiting" }, { id: "RESOLVED", label: "Resolved" }, { id: "", label: "All" }]}
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setSelected(null);
        }}
        className="mb-3"
      />
      <div className="grid gap-3 lg:grid-cols-[320px_1fr]">
        <Card className="overflow-hidden">
          {list.error && <Alert tone="destructive">{list.error}</Alert>}
          {list.loading && <p className="p-3 text-xs text-muted-foreground">Loading…</p>}
          {list.data?.items.length === 0 && <EmptyState icon={LifeBuoy} title="No tickets" description="Nothing in this list." />}
          <div className="max-h-[640px] overflow-y-auto">
            {list.data?.items.map((t) => (
              <button key={t.id} onClick={() => setSelected(t.id)} className={`block w-full border-b border-border/60 px-3 py-2.5 text-left hover:bg-muted/40 ${selected === t.id ? "bg-primary-soft/40" : ""}`}>
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-xs font-semibold leading-snug">{t.subject}</p>
                  <Badge tone={tone(t.status)}>{label(t.status)}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {t.name ?? t.email} · {timeAgo(t.updatedAt)}
                </p>
              </button>
            ))}
          </div>
        </Card>
        {selected ? <Ticket id={selected} onChanged={() => setVersion((v) => v + 1)} /> : <Card><EmptyState title="Pick a ticket" description="Its messages show here." /></Card>}
      </div>
    </div>
  );
}

function Ticket({ id, onChanged }: { id: string; onChanged: () => void }) {
  const { toast } = useToast();
  const [version, setVersion] = React.useState(0);
  const t = useLoad(() => getTicket(id), [id, version]);
  const [body, setBody] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const run = async (what: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await what();
      toast(ok);
      setBody("");
      setVersion((v) => v + 1);
      onChanged();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (t.error) return <Alert tone="destructive">{t.error}</Alert>;
  const d = t.data;
  if (!d) return <Card className="p-4 text-xs text-muted-foreground">Loading…</Card>;
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">{d.subject}</h2>
          <p className="text-xs text-muted-foreground">
            {d.name ?? "No name"} · {d.email} · opened {formatDateTime(d.createdAt)}
          </p>
        </div>
        <Select value={d.status} disabled={busy} onChange={(e) => run(() => setTicketStatus(id, e.target.value as TicketStatus), "Status changed.")}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </Select>
      </div>
      <div className="mt-3 space-y-2">
        {d.messages.map((m) => (
          <div key={m.id} className={`rounded-md border p-2 text-xs ${m.internal ? "border-warning/40 bg-warning-soft/40" : m.fromStaff ? "border-primary/30 bg-primary-soft/30" : "border-border"}`}>
            <p className="mb-0.5 text-[11px] text-muted-foreground">
              {m.internal ? "Staff note (not sent)" : m.fromStaff ? "Support" : "The person"} · {formatDateTime(m.createdAt)}
            </p>
            <p className="whitespace-pre-wrap">{m.body}</p>
          </div>
        ))}
      </div>
      {d.status === "CLOSED" ? (
        <p className="mt-3 text-xs text-muted-foreground">This ticket is closed. Change its status to answer.</p>
      ) : (
        <div className="mt-3">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} maxLength={5000} placeholder="Write an answer…" />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" disabled={busy || !body.trim()} onClick={() => run(() => replyTicket(id, body.trim(), false), "Answer sent by email.")}>
              Send to the person
            </Button>
            <Button size="sm" variant="outline" disabled={busy || !body.trim()} onClick={() => run(() => replyTicket(id, body.trim(), true), "Note saved.")}>
              Save as staff note
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
