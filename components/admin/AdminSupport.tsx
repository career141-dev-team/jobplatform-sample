"use client";

import * as React from "react";
import { CheckCircle2, LifeBuoy, Send } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { formatDateTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/shared/ui";

const ASSIGNEES = ["Unassigned", "Finance team", "Support team", "Moderation team", "Nadeesha Wijeratne"];

export function AdminSupport() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = React.useState<string | null>(store.tickets[0]?.id ?? null);
  const [reply, setReply] = React.useState("");
  const [resolution, setResolution] = React.useState("");
  const selected = store.tickets.find((t) => t.id === selectedId) ?? null;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Support</h1>
        <p className="text-xs text-muted-foreground">
          Assign tickets, respond to employers and candidates, and record resolutions. Support cannot browse all CVs by default.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-[320px_1fr]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Queue ({store.tickets.filter((t) => t.status !== "Resolved").length} open)</CardTitle>
          </CardHeader>
          <div className="max-h-[640px] overflow-y-auto">
            {store.tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                className={`block w-full border-b border-border/60 px-3 py-2.5 text-left hover:bg-muted/40 ${
                  selectedId === ticket.id ? "bg-primary-soft/40" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-xs font-semibold leading-snug">{ticket.subject}</p>
                  <Badge tone={ticket.status === "Resolved" ? "success" : ticket.status === "In progress" ? "info" : "warning"}>
                    {ticket.status}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {ticket.requester} · {ticket.category}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {ticket.priority} priority · {formatDateTime(ticket.createdAt)}
                </p>
              </button>
            ))}
          </div>
        </Card>

        {selected ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle>{selected.subject}</CardTitle>
                  <p className="text-[11px] text-muted-foreground">
                    {selected.requester} · {selected.category} · opened {formatDateTime(selected.createdAt)}
                  </p>
                </div>
                <Badge tone={selected.priority === "High" ? "destructive" : selected.priority === "Medium" ? "warning" : "muted"}>
                  {selected.priority}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Status">
                  <Select
                    value={selected.status}
                    onChange={(e) => {
                      const status = e.target.value as typeof selected.status;
                      store.updateTicket(selected.id, { status });
                      toast(`Ticket marked ${status.toLowerCase()}.`, "info");
                    }}
                  >
                    <option>Open</option>
                    <option>In progress</option>
                    <option>Resolved</option>
                  </Select>
                </Field>
                <Field label="Assigned to">
                  <Select
                    value={selected.assignedTo ?? "Unassigned"}
                    onChange={(e) => {
                      store.updateTicket(selected.id, { assignedTo: e.target.value });
                      toast(`Assigned to ${e.target.value}.`, "info");
                    }}
                  >
                    {ASSIGNEES.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="space-y-2">
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-md border p-2.5 text-xs ${
                      m.author.startsWith("Admin") ? "ml-6 border-primary/20 bg-primary-soft/40" : "mr-6 border-border bg-muted/20"
                    }`}
                  >
                    <p className="text-[11px] font-semibold">{m.author}</p>
                    <p className="mt-0.5 leading-relaxed text-muted-foreground">{m.body}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(m.at)}</p>
                  </div>
                ))}
              </div>

              {selected.resolution && (
                <div className="rounded-md border border-success/30 bg-success-soft/40 p-2.5 text-xs">
                  <p className="flex items-center gap-1 font-semibold text-success">
                    <CheckCircle2 className="h-3 w-3" /> Resolution
                  </p>
                  <p className="mt-0.5 text-muted-foreground">{selected.resolution}</p>
                </div>
              )}

              {selected.status !== "Resolved" ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <Field label="Reply to requester">
                    <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} placeholder="Write a response…" />
                  </Field>
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!reply.trim()) {
                        toast("Write a reply first.", "error");
                        return;
                      }
                      store.addTicketReply(selected.id, "Admin · Support", reply);
                      setReply("");
                      toast("Reply sent and the ticket moved to In progress.", "success");
                    }}
                  >
                    <Send className="h-3 w-3" /> Send reply
                  </Button>
                  <Field label="Resolution note" hint="Required when marking the ticket resolved.">
                    <Input value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What fixed it?" />
                  </Field>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!resolution.trim()) {
                        toast("Add a resolution note first.", "error");
                        return;
                      }
                      store.updateTicket(selected.id, { status: "Resolved", resolution });
                      toast("Ticket resolved. Resolution recorded.", "success");
                      setResolution("");
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" /> Resolve ticket
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">This ticket is resolved and retained for audit.</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <EmptyState icon={LifeBuoy} title="No ticket selected" />
          </Card>
        )}
      </div>
    </div>
  );
}
