"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, LogIn } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { Button, Card, EmptyState, LinkButton, buttonClass } from "@/components/shared/ui";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminVerification } from "@/components/admin/AdminVerification";
import { AdminJobs } from "@/components/admin/AdminJobs";
import { AdminCandidates } from "@/components/admin/AdminCandidates";
import { AdminPayments } from "@/components/admin/AdminPayments";
import { AdminPackages } from "@/components/admin/AdminPackages";
import { AdminContent } from "@/components/admin/AdminContent";
import { AdminSupport } from "@/components/admin/AdminSupport";
import { AdminMatchingQuality } from "@/components/admin/AdminMatchingQuality";
import { AdminAccess } from "@/components/admin/AdminAccess";
import { AdminAudit } from "@/components/admin/AdminAudit";

export function AdminApp({ slug }: { slug: string[] }) {
  const store = usePlatformStore();
  const router = useRouter();

  if (store.session.role !== "admin" || !store.session.adminTwoFactorPassed) {
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-lg p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warning-soft text-warning">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Staff sign-in with two-step verification</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Admin accounts are created by an authorised administrator. Access is role-based and a second verification step is
            required.
          </p>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/auth?intent=admin" className={buttonClass("primary", "md")}>
              <LogIn className="h-4 w-4" /> Staff sign in
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                store.adminStepTwo("141141");
                router.push("/admin");
              }}
            >
              Demo super admin
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const [view] = slug;
  switch (view) {
    case undefined:
      return <AdminOverview />;
    case "verification":
      return <AdminVerification />;
    case "jobs":
      return <AdminJobs />;
    case "candidates":
      return <AdminCandidates />;
    case "payments":
      return <AdminPayments />;
    case "packages":
      return <AdminPackages />;
    case "content":
      return <AdminContent />;
    case "support":
      return <AdminSupport />;
    case "matching":
      return <AdminMatchingQuality />;
    case "access":
      return <AdminAccess />;
    case "audit":
      return <AdminAudit />;
    default:
      return (
        <div className="px-4 py-16">
          <EmptyState
            icon={ShieldCheck}
            title="Screen not found"
            description="Use the admin navigation to continue."
            action={<LinkButton href="/admin">Back to overview</LinkButton>}
          />
        </div>
      );
  }
}
