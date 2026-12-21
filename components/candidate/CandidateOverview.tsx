"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowRight, Bookmark, ChevronRight, FileText, MessageSquare, Sparkles, UserRound } from "lucide-react";
import { timeAgo } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Metric, MetricBand, PageHeader, Progress } from "@/components/shared/ui";
import { JobCard } from "@/components/shared/JobBits";
import { api } from "@/lib/api";
import { toJob, type RawJob } from "@/lib/public";
import { ApplicationRow, STATUS_LABEL, listConversations, listSavedJobs, unreadMessages, useCall } from "@/lib/candidate";
import { useAuthStore } from "@/store/useAuthStore";

/** The candidate's home. Everything here comes from the real API (DEMO-06 and DEMO-07). */
export function CandidateOverview(_props: { candidate?: unknown }) {
  const user = useAuthStore((s) => s.user);
  const overview = useCall(() =>
    api<{ progress: { percent: number; missing: string[] }; recentApplications: ApplicationRow[]; applicationsTotal: number; recommendedJobs: RawJob[] }>("/me/overview"),
  );
  // The overview's own message count is a stub on the backend (TODO BE-29), so the messages come from their own calls.
  const unread = useCall(unreadMessages);
  const convos = useCall(listConversations);
  const saved = useCall(listSavedJobs);

  const completion = { percent: overview.data?.progress.percent ?? 0, missing: overview.data?.progress.missing ?? [] };
  const recent = overview.data?.recentApplications ?? [];
  const unreadCount = unread.data?.unread ?? 0;

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title={`Good to see you${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}.`}
        description={`${completion.percent}% profile complete`}
        actions={
          <>
            <Link
              href="/candidate/jobs"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Find jobs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/candidate/profile"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
            >
              <UserRound className="h-3.5 w-3.5" /> Edit profile
            </Link>
          </>
        }
      />

      <MetricBand>
        {[
          { label: "Applications", value: overview.data?.applicationsTotal ?? 0, icon: FileText, href: "/candidate/applications", note: "Sent to employers" },
          { label: "Saved jobs", value: saved.data?.total ?? 0, icon: Bookmark, href: "/candidate/saved", note: "Shortlist to review later" },
          { label: "Unread messages", value: unreadCount, icon: MessageSquare, href: "/candidate/messages", note: unreadCount ? "Employer is waiting" : "You are up to date" },
        ].map((stat) => (
          <Metric key={stat.label} {...stat} />
        ))}
      </MetricBand>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <div>
            <div className="mb-2 flex items-end justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
                  <Sparkles className="h-4 w-4 text-primary" /> Recommended for you
                </h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Live jobs that fit your preferences.</p>
              </div>
              <Link href="/candidate/jobs" className="text-xs font-medium text-primary hover:underline">
                All jobs
              </Link>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2">
              {(overview.data?.recommendedJobs ?? []).map((raw) => (
                <JobCard key={raw.id} job={toJob(raw)} />
              ))}
              {overview.data && overview.data.recommendedJobs.length === 0 && (
                <p className="text-xs text-muted-foreground">Add job preferences to your profile to get recommendations.</p>
              )}
            </div>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent applications</CardTitle>
              <Link href="/candidate/applications" className="text-[11px] font-medium text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <div className="divide-y divide-border">
              {recent.map((app) => (
                <Link key={app.id} href={`/candidate/applications/${app.id}`} className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-muted/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{app.job.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {app.job.companyName} · updated {timeAgo(app.updatedAt)}
                    </p>
                  </div>
                  <Badge tone="muted">{STATUS_LABEL[app.status]}</Badge>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                </Link>
              ))}
              {overview.data && recent.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">No applications yet. Start with a recommended role above.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Profile strength</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-end justify-between">
                <span className="text-2xl font-semibold">{completion.percent}%</span>
              </div>
              <Progress value={completion.percent} />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {completion.missing.length
                  ? `Still to add: ${completion.missing.slice(0, 3).join(", ")}${completion.missing.length > 3 ? "…" : ""}. Optional details can wait.`
                  : "Your profile is complete. Keep it current for better explanations."}
              </p>
              <Link href="/candidate/profile" className="inline-flex text-xs font-medium text-primary hover:underline">
                Improve profile →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Messages
                <Badge tone={unreadCount ? "primary" : "muted"}>{unreadCount} unread</Badge>
              </CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {(convos.data?.items ?? []).slice(0, 3).map((c) => (
                <Link key={c.id} href="/candidate/messages" className="block px-3 py-2.5 hover:bg-muted/40">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium">{c.companyName ?? "Employer"}</p>
                    {c.unread > 0 && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                  </div>
                  {c.lastMessage && <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{c.lastMessage.body}</p>}
                  {c.lastMessageAt && <p className="mt-0.5 text-[11px] text-muted-foreground/80">{timeAgo(c.lastMessageAt)}</p>}
                </Link>
              ))}
              {convos.data && convos.data.items.length === 0 && <p className="px-3 py-6 text-center text-xs text-muted-foreground">No conversations yet.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
