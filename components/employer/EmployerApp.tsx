"use client";

import Link from "next/link";
import { Building2, LogIn } from "lucide-react";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { NotAllowed } from "@/components/shared/NotAllowed";
import { Card, EmptyState, LinkButton, buttonClass } from "@/components/shared/ui";
import { CompanySetup, QuickPost } from "@/components/employer/CompanyStart";
import { MyJobs } from "@/components/employer/MyJobs";
import { PostJob } from "@/components/employer/PostJob";
import { Applicants } from "@/components/employer/Applicants";
import { EmployerInbox } from "@/components/employer/EmployerInbox";
import { CompanyPage } from "@/components/employer/CompanyPage";

/** Employer area. Who is signed in, and which company, come from GET /auth/me. */
export function EmployerApp({ slug }: { slug: string[] }) {
  const user = useAuthStore((s) => s.user);
  const companyId = user?.companies?.[0]?.company.id;
  const [view, id] = slug;
  const refused = useAuthStore((s) => s.refused);

  if (user && areaOf(user) !== "employer") return <NotAllowed />;
  if (user && !companyId) return <CompanySetup />;
  if (!user && view === "jobs" && id === "new") return <QuickPost />;

  if (!user || !companyId) {
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-lg p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-info-soft text-info">
            <Building2 className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Employer sign in required</h1>
          {refused && (
            <p className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
              This account was deleted or is no longer active. If this is a mistake, contact support.
            </p>
          )}
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            The employer workspace shows only your company's jobs, applications and messages.
          </p>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/auth?intent=employer" className={buttonClass("primary", "md")}>
              <LogIn className="h-4 w-4" /> Sign in
            </Link>
            <Link href="/employer/jobs/new" className={buttonClass("outline", "md")}>
              Quick post, no account
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (view === "jobs") return id ? <PostJob companyId={companyId} jobId={id === "new" ? undefined : id} /> : <MyJobs companyId={companyId} />;
  if (view === "applications") return <Applicants companyId={companyId} />;
  if (view === "messages") return <EmployerInbox companyId={companyId} />;
  if (view === "company") return <CompanyPage companyId={companyId} />;
  return (
    <div className="px-4 py-16">
      <EmptyState
        icon={Building2}
        title={view ? "Not connected on the demo yet" : "Welcome back"}
        description={view ? "This screen is not built on the live service yet. Jobs, applications, messages and the company page are." : "Post a vacancy, review applicants or message candidates."}
        action={
          <div className="flex justify-center gap-2">
            <LinkButton href="/employer/jobs/new">Post a vacancy</LinkButton>
            <LinkButton href="/employer/applications">Applications</LinkButton>
          </div>
        }
      />
    </div>
  );
}
