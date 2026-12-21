"use client";

import Link from "next/link";
import { ShieldCheck, LogIn } from "lucide-react";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { adminCan, staffTwoStep } from "@/lib/admin";
import { useLoad } from "@/lib/public";
import { NotAllowed } from "@/components/shared/NotAllowed";
import { Alert, Card, EmptyState, LinkButton, buttonClass } from "@/components/shared/ui";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminJobs } from "@/components/admin/AdminJobs";
import { AdminCandidates } from "@/components/admin/AdminCandidates";
import { AdminSupport } from "@/components/admin/AdminSupport";

/** Staff area. The sign-in comes from GET /auth/me; the staff two-step is read from GET /auth/2fa, never assumed. */
export function AdminApp({ slug }: { slug: string[] }) {
  const user = useAuthStore((s) => s.user);
  const ready = useAuthStore((s) => s.ready);
  const staff = !!user && areaOf(user) === "admin";
  const twoStep = useLoad(() => (staff ? staffTwoStep() : Promise.resolve(null)), [staff]);

  if (!ready) return <p className="px-4 py-12 text-center text-xs text-muted-foreground">Loading…</p>;
  if (user && !staff) return <NotAllowed />;

  if (!user) {
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-lg p-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warning-soft text-warning">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Staff sign-in with two-step verification</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Admin accounts are created by an authorised administrator. Access is role-based and a second verification step is required.
          </p>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/auth?intent=admin" className={buttonClass("primary", "md")}>
              <LogIn className="h-4 w-4" /> Staff sign in
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (twoStep.loading) return <p className="px-4 py-12 text-center text-xs text-muted-foreground">Checking two-step sign-in…</p>;
  if (twoStep.error) return <div className="px-4 py-12"><Alert tone="destructive">{twoStep.error}</Alert></div>;
  if (twoStep.data && !twoStep.data.totp) {
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-lg p-6 text-center">
          <h1 className="text-base font-semibold">Two-step verification is not set up</h1>
          <p className="mt-1 text-xs text-muted-foreground">Staff must have an authenticator app on their account. Ask a super admin to reset it, then sign in again.</p>
        </Card>
      </div>
    );
  }

  const [view] = slug;
  if ((view === "jobs" || view === "candidates" || view === "support") && !adminCan(user.roles, view)) {
    return (
      <div className="px-4 py-16">
        <EmptyState
          icon={ShieldCheck}
          title="Your role cannot open this screen"
          description="Held jobs and duplicate CVs are for moderation staff, support tickets for support staff."
          action={<LinkButton href="/admin">Back to overview</LinkButton>}
        />
      </div>
    );
  }
  switch (view) {
    case undefined:
      return <AdminOverview />;
    case "jobs":
      return <AdminJobs />;
    case "candidates":
      return <AdminCandidates />;
    case "support":
      return <AdminSupport />;
    default:
      return (
        <div className="px-4 py-16">
          <EmptyState
            icon={ShieldCheck}
            title="Not connected on the demo yet"
            description="This staff screen is not built yet. Held jobs, duplicate CVs and support tickets are."
            action={<LinkButton href="/admin">Back to overview</LinkButton>}
          />
        </div>
      );
  }
}
