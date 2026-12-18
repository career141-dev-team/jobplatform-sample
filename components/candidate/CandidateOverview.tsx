"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileText,
  MessageSquare,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate } from "@/types";
import { matchCandidateToJob } from "@/lib/matching";
import { profileCompletion, reviewDue } from "@/lib/profile";
import { formatDate, stageColor, timeAgo } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Metric,
  MetricBand,
  PageHeader,
  Progress,
  useToast,
} from "@/components/shared/ui";
import { JobCard } from "@/components/shared/JobBits";
import { api } from "@/lib/api";
import { toJob, type RawJob } from "@/lib/public";
import { useCall } from "@/lib/candidate";
import { useAuthStore } from "@/store/useAuthStore";

export function CandidateOverview({ candidate }: { candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const user = useAuthStore((s) => s.user);
  // DEMO-06: the profile bar and the recommended jobs are real; applications and messages stay sample data until their tasks.
  const overview = useCall(() => api<{ progress: { percent: number; missing: string[] }; recommendedJobs: RawJob[] }>("/me/overview"));
  const completion = { percent: overview.data?.progress.percent ?? 0, missing: overview.data?.progress.missing ?? [] };
  const applications = store.applications
    .filter((a) => a.candidateId === candidate.id)
    .sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
  const unreadMessages = store.conversations
    .filter((c) => c.candidateId === candidate.id)
    .flatMap((c) => c.messages.filter((m) => m.sender === "employer" && !m.read)).length;
  const unreadNotifications = store.notifications.filter(
    (n) => n.audience === "candidate" && n.recipientId === candidate.id && !n.read,
  ).length;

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
          { label: "Applications", value: applications.filter((a) => a.stage !== "Withdrawn").length, icon: FileText, href: "/candidate/applications", note: `${applications.filter((a) => a.cvViewed).length} with CV viewed` },
          { label: "Saved jobs", value: candidate.savedJobIds.length, icon: Bookmark, href: "/candidate/saved", note: "Shortlist to review later" },
          { label: "Unread messages", value: unreadMessages, icon: MessageSquare, href: "/candidate/messages", note: unreadMessages ? "Employer is waiting" : "You are up to date" },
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
              {applications.slice(0, 4).map((app) => {
                const job = store.jobs.find((j) => j.id === app.jobId);
                const company = store.companies.find((c) => c.id === app.companyId);
                return (
                  <Link
                    key={app.id}
                    href={`/candidate/applications/${app.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-muted/40"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[11px] font-bold text-white"
                      style={{ backgroundColor: company?.logoColor }}
                    >
                      {company?.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{job?.title}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {company?.name} · submitted {timeAgo(app.submittedAt)}
                      </p>
                    </div>
                    <Badge tone={store.phase === 2 ? (stageColor(app.stage) as "info") : "muted"}>
                      {store.phase === 2 ? app.stage : "Submitted"}
                    </Badge>
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  </Link>
                );
              })}
              {applications.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                  No applications yet. Start with a recommended role above.
                </p>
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
                Unread messages
                <Badge tone={unreadMessages ? "primary" : "muted"}>{unreadMessages}</Badge>
              </CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {store.conversations
                .filter((c) => c.candidateId === candidate.id)
                .slice(0, 3)
                .map((conv) => {
                  const last = conv.messages[conv.messages.length - 1];
                  const company = store.companies.find((c) => c.id === conv.companyId);
                  return (
                    <Link key={conv.id} href="/candidate/messages" className="block px-3 py-2.5 hover:bg-muted/40">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium">{company?.name}</p>
                        {last && !last.read && last.sender === "employer" && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{last?.body}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground/80">{last ? timeAgo(last.at) : ""}</p>
                    </Link>
                  );
                })}
              {store.conversations.filter((c) => c.candidateId === candidate.id).length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">No conversations yet.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <p className="text-xs font-semibold">Activity insight</p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {applications.filter((a) => a.cvViewed).length} of your {applications.length} applications have had a first CV view.
                Views and downloads are recruiter activity, not a shortlisting decision.
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Eye className="h-3 w-3" /> First views notify you once only.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
