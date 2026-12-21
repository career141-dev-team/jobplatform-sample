"use client";

import * as React from "react";
import { MessageSquare, Send } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { timeAgo } from "@/lib/utils";
import { Conversation, Message, errorText, listConversations, listMessages, markConversationRead, sendMessage } from "@/lib/candidate";
import { cn } from "@/lib/utils";
import { Alert, Badge, Button, Card, EmptyState, Textarea } from "@/components/shared/ui";

function Thread({ convo, onRead }: { convo: Conversation; onRead: () => void }) {
  const me = useAuthStore((s) => s.user?.id);
  const [messages, setMessages] = React.useState<Message[] | null>(null);
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const load = React.useCallback(() => {
    listMessages(convo.id).then(
      (p) => setMessages([...p.items].reverse()), // the API sends newest first
      (e) => setError(errorText(e)),
    );
  }, [convo.id]);
  React.useEffect(() => {
    setMessages(null);
    setError("");
    load();
    markConversationRead(convo.id).then(onRead, () => undefined);
    const t = setInterval(load, 30_000); // no live socket in this screen yet
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convo.id]);

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await sendMessage(convo.id, text.trim());
      setText("");
      load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <p className="text-sm font-semibold">{convo.companyName ?? "Employer"}</p>
        <p className="text-xs text-muted-foreground">{convo.jobTitle}</p>
      </div>
      <div className="min-h-[240px] flex-1 space-y-2 overflow-y-auto p-4">
        {messages === null && !error && <p className="text-center text-xs text-muted-foreground">Loading…</p>}
        {messages?.map((m) => (
          <div key={m.id} className={cn("max-w-[80%] rounded-lg px-3 py-2 text-xs", m.senderId === me ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
            <p className="whitespace-pre-wrap">{m.body}</p>
            {m.attachment && <p className="mt-1 text-[10px] opacity-70">Attachment: {m.attachment.name}</p>}
            <p className="mt-1 text-[10px] opacity-60">{timeAgo(m.createdAt)}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2 border-t border-border p-3">
        {error && <Alert tone="destructive">{error}</Alert>}
        <Textarea rows={2} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" />
        <div className="flex justify-end">
          <Button size="sm" disabled={busy || !text.trim()} onClick={send}>
            <Send className="h-3.5 w-3.5" /> {busy ? "Sending…" : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CandidateMessages(_props: { candidate?: unknown }) {
  const [rows, setRows] = React.useState<Conversation[] | null>(null);
  const [error, setError] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    listConversations().then(
      (p) => setRows(p.items),
      (e) => setError(errorText(e)),
    );
  }, []);
  React.useEffect(load, [load]);

  const open = rows?.find((r) => r.id === openId) ?? null;
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-1">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Messages</h1>
        <p className="text-xs text-muted-foreground">Employers write to you about an application. You can reply here.</p>
      </div>
      {error && <Alert tone="destructive">{error}</Alert>}
      {!error && rows === null && <p className="py-10 text-center text-xs text-muted-foreground">Loading…</p>}
      {rows && rows.length === 0 && (
        <EmptyState icon={MessageSquare} title="No messages yet" description="When an employer writes to you about an application, it appears here." />
      )}
      {rows && rows.length > 0 && (
        <Card className="grid min-h-[420px] overflow-hidden md:grid-cols-[300px_1fr]">
          <div className="max-h-[560px] overflow-y-auto border-b border-border md:border-b-0 md:border-r">
            {rows.map((r) => (
              <button
                key={r.id}
                onClick={() => setOpenId(r.id)}
                className={cn("block w-full border-b border-border/60 px-3.5 py-3 text-left hover:bg-muted/50", r.id === openId && "bg-muted/60")}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold">{r.companyName ?? "Employer"}</p>
                  {r.unread > 0 && <Badge tone="primary">{r.unread}</Badge>}
                </div>
                <p className="truncate text-[11px] text-muted-foreground">{r.jobTitle}</p>
                {r.lastMessage && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{r.lastMessage.body}</p>}
              </button>
            ))}
          </div>
          <div>
            {open ? (
              <Thread key={open.id} convo={open} onRead={load} />
            ) : (
              <p className="p-8 text-center text-xs text-muted-foreground">Choose a conversation.</p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
