"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate, Conversation } from "@/types";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { Avatar, Badge, Button, Card, EmptyState, Input, LinkButton, buttonClass, useToast } from "@/components/shared/ui";

export function CandidateMessages({ candidate }: { candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const conversations = store.conversations
    .filter((c) => c.candidateId === candidate.id)
    .sort((a, b) => {
      const aLast = a.messages[a.messages.length - 1]?.at ?? "";
      const bLast = b.messages[b.messages.length - 1]?.at ?? "";
      return +new Date(bLast) - +new Date(aLast);
    });
  const [selectedId, setSelectedId] = React.useState<string | null>(conversations[0]?.id ?? null);
  const [body, setBody] = React.useState("");
  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const company = store.companies.find((c) => c.id === selected?.companyId);
  const job = store.jobs.find((j) => j.id === selected?.jobId);
  const application = store.applications.find(
    (a) => a.jobId === selected?.jobId && a.candidateId === candidate.id,
  );

  React.useEffect(() => {
    if (selected) store.markConversationRead(selected.id, "candidate");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const send = () => {
    if (!selected || !body.trim()) {
      toast("Write a message first.", "error");
      return;
    }
    const result = store.sendMessage({
      conversationId: selected.id,
      jobId: selected.jobId,
      candidateId: candidate.id,
      companyId: selected.companyId,
      from: "candidate",
      body,
      authorName: candidate.name,
    });
    if (result.ok) {
      setBody("");
      toast("Message sent", "success");
    } else {
      toast(result.message, "error");
    }
  };

  if (conversations.length === 0) {
    return (
      <div className="px-4 py-16">
        <Card>
          <EmptyState
            icon={MessageSquare}
            title="No messages yet"
            description="Conversations start when an employer messages you about an application."
            action={<LinkButton href="/candidate/applications" variant="outline">View applications</LinkButton>}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Messages</h1>
        <p className="text-xs text-muted-foreground">Application-linked conversations with employers. Replies notify the recruiter.</p>
      </div>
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
                const last = conv.messages[conv.messages.length - 1];
                const unread = conv.messages.filter((m) => m.sender === "employer" && !m.read).length;
                const c = store.companies.find((x) => x.id === conv.companyId);
                const j = store.jobs.find((x) => x.id === conv.jobId);
                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedId(conv.id)}
                    className={`flex w-full items-start gap-2 border-b border-border/60 px-3 py-2.5 text-left transition hover:bg-muted/40 ${
                      selectedId === conv.id ? "bg-primary-soft/40" : ""
                    }`}
                  >
                    <Avatar name={c?.name ?? "Employer"} color={c?.logoColor} size="sm" square />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-xs font-semibold">{c?.name}</p>
                        {unread > 0 && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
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
            {selected && company ? (
              <>
                <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
                  <button onClick={() => setSelectedId(null)} className="md:hidden" aria-label="Back to conversations">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Avatar name={company.name} color={company.logoColor} size="sm" square />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{company.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {selected.subject} · {job?.location.city}
                    </p>
                  </div>
                  {application && (
                    <Link href={`/candidate/applications/${application.id}`} className={buttonClass("outline", "sm")}>
                      Application
                    </Link>
                  )}
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-muted/10 p-3">
                  {selected.messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === "candidate" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-lg border px-3 py-2 ${
                          m.sender === "candidate" ? "border-primary/20 bg-primary-soft" : "border-border bg-card"
                        }`}
                      >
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
                      onKeyDown={(e) => e.key === "Enter" && send()}
                      placeholder="Reply to the recruiter…"
                      aria-label="Message"
                    />
                    <Button onClick={send}>
                      <Send className="h-3.5 w-3.5" /> Send
                    </Button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Messages are linked to this vacancy and visible to the company's permitted recruiters.
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState icon={MessageSquare} title="Select a conversation" description="Pick an employer thread to read and reply." />
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
