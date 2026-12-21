"use client";

import Link from "next/link";
import { Building2, LogIn } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { NotAllowed } from "@/components/shared/NotAllowed";
import { Card, EmptyState, LinkButton, buttonClass } from "@/components/shared/ui";
import { EmployerOverview } from "@/components/employer/EmployerOverview";
import { EmployerJobs } from "@/components/employer/EmployerJobs";
import { VacancyBuilder } from "@/components/employer/VacancyBuilder";
import { EmployerApplications } from "@/components/employer/EmployerApplications";
import { CandidateSearch } from "@/components/employer/CandidateSearch";
import { EmployerMessages } from "@/components/employer/EmployerMessages";
import { EmployerAnalytics } from "@/components/employer/EmployerAnalytics";
import { EmployerCompany } from "@/components/employer/EmployerCompany";
import { EmployerBilling } from "@/components/employer/EmployerBilling";
import { EmployerSettings } from "@/components/employer/EmployerSettings";

export function EmployerApp({ slug }: { slug: string[] }) {
  const store = usePlatformStore();
  const user = useAuthStore((s) => s.user);
  const refused = useAuthStore((s) => s.refused);
  const company = store.companies.find((c) => c.id === store.session.companyId);

  if (user && areaOf(user) !== "employer") return <NotAllowed />;

  if (store.session.role !== "employer" || !company) {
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
            The employer workspace shows only your company's jobs, applications, messages and invoices.
          </p>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/auth?intent=employer" className={buttonClass("primary", "md")}>
              <LogIn className="h-4 w-4" /> Sign in
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const member =
    company.team.find((m) => m.id === store.session.employerMemberId) ?? company.team[0];
  const permissions = member?.permissions ?? {
    postJobs: true,
    viewCVs: true,
    downloadCVs: true,
    message: true,
    manageBilling: true,
  };
  const [view, id] = slug;

  const node = (() => {
    switch (view) {
      case undefined:
        return <EmployerOverview company={company} />;
      case "jobs":
        if (id === "new") return <VacancyBuilder company={company} />;
        if (id) return <VacancyBuilder company={company} jobId={id} />;
        return <EmployerJobs company={company} />;
      case "applications":
        return <EmployerApplications company={company} applicationId={id} permissions={permissions} />;
      case "search":
        return <CandidateSearch company={company} />;
      case "messages":
        return <EmployerMessages company={company} canMessage={permissions.message} />;
      case "analytics":
        return <EmployerAnalytics company={company} />;
      case "company":
        return <EmployerCompany company={company} />;
      case "billing":
        return <EmployerBilling company={company} invoiceId={id} canManageBilling={permissions.manageBilling} />;
      case "settings":
        return <EmployerSettings company={company} memberId={member?.id} />;
      default:
        return (
          <div className="px-4 py-16">
            <EmptyState
              icon={Building2}
              title="Screen not found"
              description="Use the employer navigation to continue."
              action={<LinkButton href="/employer">Back to overview</LinkButton>}
            />
          </div>
        );
    }
  })();

  return (
    <>
      {!permissions.viewCVs && (view === "applications" || view === "search") && (
        <div className="mx-3 mt-3 rounded-md border border-warning/30 bg-warning-soft/60 px-3 py-2 text-xs sm:mx-5 lg:mx-7">
          Your current team role does not include CV access. Switch the acting team member in Settings to demo permitted access.
        </div>
      )}
      {node}
    </>
  );
}
