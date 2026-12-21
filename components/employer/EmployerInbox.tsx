"use client";

import * as React from "react";
import { errorText } from "@/lib/candidate";
import { Message, listConversations, listMessages, markConversationRead, replyMessage } from "@/lib/employer";
import { useLoad } from "@/lib/public";
import { cn, timeAgo } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { Alert, Button, EmptyState, Textarea } from "@/components/shared/ui";

/** The company's conversations with applicants, on the real API. */
export function EmployerInbox({ companyId }: { companyId: string }) {
  const me = useAuthStore((s) => s.user?.id);
  const [tick, setTick] = React.useState(0);
  const list = useLoad(() => listConversations(companyId), [companyId, tick]);
  const [openId, setOpenId] = React.useState("");
  const [msgs, setMsgs] = React.useState<Message[]>([]);
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const open = async (id: string) => {
    setOpenId(id);
    setError("");
    try {
      setMsgs((await listMessages(id)).items.slice().reverse()); // the API sends newest first
      await markConversationRead(id);
      setTick((t) => t + 1);
    } catch (e) {
      setError(errorText(e));
    }
  };
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      const m = await replyMessage(openId, text.trim());
      setMsgs((a) => [...a, m]);
      setText("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Messages</h1>
      <p className="mb-3 text-xs text-muted-foreground">Start a conversation from an applicant's profile under Applications.</p>
      {list.error && <Alert tone="destructive">{list.error}</Alert>}
      {list.data && list.data.items.length === 0 && <EmptyState title="No conversations yet" description="Message an applicant and the conversation appears here." />}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="grid content-start gap-2">
          {list.data?.items.map((c) => (
            <button key={c.id} onClick={() => open(c.id)} className={cn("rounded-lg border p-3 text-left text-xs", openId === c.id ? "border-primary bg-primary/5" : "border-border bg-card")}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{c.candidateName ?? "Candidate"}</span>
                {c.unread > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{c.unread}</span>}
              </div>
              <p className="truncate text-muted-foreground">{c.jobTitle}</p>
              <p className="truncate">{c.lastMessage?.body}</p>
            </button>
          ))}
        </div>
        {openId && (
          <div className="rounded-lg border border-border bg-card p-3">
            {error && <Alert tone="destructive">{error}</Alert>}
            <div className="mb-3 grid max-h-[28rem] gap-2 overflow-y-auto">
              {msgs.map((m) => (
                <div key={m.id} className={cn("max-w-[85%] rounded-lg px-3 py-2 text-xs", m.senderId === me ? "ml-auto bg-primary text-primary-foreground" : "bg-muted")}>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  <p className="mt-0.5 text-[10px] opacity-70">{timeAgo(m.createdAt)}</p>
                </div>
              ))}
            </div>
            <Textarea rows={2} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" />
            <div className="mt-2 flex justify-end">
              <Button size="sm" disabled={busy || !text.trim()} onClick={send}>
                Send
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
