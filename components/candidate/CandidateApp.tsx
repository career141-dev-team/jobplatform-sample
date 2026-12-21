"use client";

import * as React from "react";
import Link from "next/link";
import { LogIn, UserRound } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { NotAllowed } from "@/components/shared/NotAllowed";
import { Card, EmptyState, LinkButton, buttonClass } from "@/components/shared/ui";
import { CandidateOverview } from "@/components/candidate/CandidateOverview";
import { CandidateJobsPage } from "@/components/candidate/CandidateJobsPage";
import { CandidateSaved } from "@/components/candidate/CandidateSaved";
import { CandidateApplications } from "@/components/candidate/CandidateApplications";
import { CandidateMessages } from "@/components/candidate/CandidateMessages";
import { CandidateProfile } from "@/components/candidate/CandidateProfile";
import { CandidateAlerts } from "@/components/candidate/CandidateAlerts";
import { CandidateCompanies } from "@/components/candidate/CandidateCompanies";
import { JobDetailPage } from "@/components/shared/JobDetailPage";

export function CandidateApp({ slug }: { slug: string[] }) {
  const store = usePlatformStore();
  const user = useAuthStore((s) => s.user);
  const refused = useAuthStore((s) => s.refused);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);

  if (user && areaOf(user) !== "candidate") return <NotAllowed />;

  if (!candidate) {
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-lg p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Candidate sign in required</h1>
          {refused && (
            <p className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
              This account was deleted or is no longer active. If this is a mistake, contact support.
            </p>
          )}
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Browse jobs freely as a guest, or sign in to apply, save roles, track applications and receive CV activity updates.
          </p>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/auth?intent=candidate" className={buttonClass("primary", "md")}>
              <LogIn className="h-4 w-4" /> Sign in
            </Link>
            <LinkButton href="/jobs" variant="ghost">
              Browse jobs
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  const [view, id] = slug;
  switch (view) {
    case undefined:
      return <CandidateOverview candidate={candidate} />;
    case "jobs":
      if (id) return <JobDetailPage jobId={id} mode="candidate" />;
      return <CandidateJobsPage />;
    case "saved":
      return <CandidateSaved candidate={candidate} />;
    case "applications":
      return <CandidateApplications candidate={candidate} applicationId={id} />;
    case "messages":
      return <CandidateMessages candidate={candidate} />;
    case "profile":
      return <CandidateProfile candidate={candidate} />;
    case "alerts":
      return <CandidateAlerts candidate={candidate} />;
    case "companies":
      return <CandidateCompanies candidate={candidate} />;
    default:
      return (
        <div className="px-4 py-16">
          <EmptyState
            icon={UserRound}
            title="Screen not found"
            description="Use the candidate navigation to continue."
            action={<LinkButton href="/candidate">Back to overview</LinkButton>}
          />
        </div>
      );
  }
}
