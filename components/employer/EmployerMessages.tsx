"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company } from "@/types";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { Alert, Avatar, Badge, Button, Card, EmptyState, Input, LinkButton, useToast } from "@/components/shared/ui";

export function EmployerMessages({ company, canMessage }: { company: Company; canMessage: boolean }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const conversations = store.conversations
    .filter((c) => c.companyId === company.id)
    .sort((a, b) => {
      const aLast = a.messages[a.messages.length - 1]?.at ?? "";
      const bLast = b.messages[b.messages.length - 1]?.at ?? "";
      return +new Date(bLast) - +new Date(aLast);
    });
  const [selectedId, setSelectedId] = React.useState<string | null>(conversations[0]?.id ?? null);
  const [body, setBody] = React.useState("");
  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const candidate = store.candidates.find((c) => c.id === selected?.candidateId);
  const job = store.jobs.find((j) => j.id === selected?.jobId);
  const application = store.applications.find(
    (a) => a.jobId === selected?.jobId && a.candidateId === selected?.candidateId,
  );

  React.useEffect(() => {
    if (selected) store.markConversationRead(selected.id, "employer");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const send = () => {
    if (!selected || !candidate) return;
    const result = store.sendMessage({
      conversationId: selected.id,
      jobId: selected.jobId,
      candidateId: selected.candidateId,
      companyId: company.id,
      from: "employer",
      body,
      authorName: "Recruiter",
    });
    if (!result.ok) {
      toast(result.message, "error");
      return;
    }
    setBody("");
    toast("Message sent. Candidate notified.", "success");
  };

  if (conversations.length === 0) {
    return (
      <div className="px-4 py-16">
        <Card>
          <EmptyState
            icon={MessageSquare}
            title="No conversations yet"
            description="Message a candidate from an application to start an application-linked conversation."
            action={<LinkButton href="/employer/applications" size="sm">Review applications</LinkButton>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Messages</h1>
        <p className="text-xs text-muted-foreground">Application-linked conversations. Sending a message notifies the candidate.</p>
      </div>
      {!canMessage && (
        <div className="mb-3">
          <Alert tone="warning">Your team role does not include messaging candidates. Switch the acting member in Settings.</Alert>
        </div>
      )}
      <Card className="overflow-hidden">
        <div className="grid min-h-[560px] md:grid-cols-[280px_1fr]">
          <div className={`border-r border-border ${selected ? "hidden md:block" : "block"}`}>
            <div className="border-b border-border px-3 py-2">
              <p className="text-[11px] font-semibold tracking-wide text-muted-foreground">
                Conversations ({conversations.length})
              </p>
            </div>
            <div className="max-h-[560px] overflow-y-auto">
              {conversations.map((conv) => {
                const c = store.candidates.find((x) => x.id === conv.candidateId);
                const j = store.jobs.find((x) => x.id === conv.jobId);
                const last = conv.messages[conv.messages.length - 1];
                const unread = conv.messages.filter((m) => m.sender === "candidate" && !m.read).length;
                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedId(conv.id)}
                    className={`flex w-full items-start gap-2 border-b border-border/60 px-3 py-2.5 text-left hover:bg-muted/40 ${
                      selectedId === conv.id ? "bg-primary-soft/40" : ""
                    }`}
                  >
                    <Avatar name={c?.name ?? "Candidate"} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-xs font-semibold">{c?.name}</p>
                        {unread > 0 && <Badge tone="primary">{unread}</Badge>}
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">{j?.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{last?.body}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground/80">{last ? timeAgo(last.at) : ""}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`flex min-h-[560px] flex-col ${selected ? "block" : "hidden md:flex"}`}>
            {selected && candidate && job ? (
              <>
                <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
                  <button onClick={() => setSelectedId(null)} className="md:hidden" aria-label="Back">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Avatar name={candidate.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{candidate.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{job.title} · {candidate.city}</p>
                  </div>
                  {application && (
                    <Link href={`/employer/applications/${application.id}`} className="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted">
                      Application
                    </Link>
                  )}
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto bg-muted/10 p-3">
                  {selected.messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === "employer" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-lg border px-3 py-2 ${m.sender === "employer" ? "border-primary/20 bg-primary-soft" : "border-border bg-card"}`}>
                        <p className="text-[11px] font-semibold">{m.authorName}</p>
                        <p className="mt-0.5 text-xs leading-relaxed">{m.body}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(m.at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border p-2.5">
                  <div className="flex gap-2">
                    <Input
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && canMessage && send()}
                      placeholder="Write to the candidate…"
                      disabled={!canMessage}
                      aria-label="Message"
                    />
                    <Button onClick={send} disabled={!canMessage}>
                      <Send className="h-3.5 w-3.5" /> Send
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Only team members with messaging permission can send. The candidate is notified immediately.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState icon={MessageSquare} title="Select a conversation" />
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
