"use client";

import Link from "next/link";
import { Briefcase, LifeBuoy, Users } from "lucide-react";
import { getQueue, Queue } from "@/lib/admin";
import { useLoad } from "@/lib/public";
import { Alert, Card } from "@/components/shared/ui";

/** What waits for the signed-in staff member. The API returns only the counts of the roles they hold. */
const TILES: { key: keyof Queue; label: string; href?: string; icon: typeof Users }[] = [
  { key: "heldJobs", label: "Held jobs", href: "/admin/jobs", icon: Briefcase },
  { key: "jobReports", label: "Reported jobs", href: "/admin/jobs", icon: Briefcase },
  { key: "cvConflicts", label: "Duplicate CVs", href: "/admin/candidates", icon: Users },
  { key: "openTickets", label: "Open tickets", href: "/admin/support", icon: LifeBuoy },
  { key: "publishErrors", label: "Publishing errors", icon: Briefcase },
  { key: "companyVerifications", label: "Company verifications", icon: Users },
  { key: "paymentIssues", label: "Payment issues", icon: Users },
  { key: "searchRequests", label: "Search requests", icon: Users },
];

export function AdminOverview() {
  const q = useLoad(getQueue, []);
  const tiles = TILES.filter((t) => q.data && t.key in q.data);
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Admin overview</h1>
      <p className="mb-4 text-xs text-muted-foreground">Work waiting for you, by your role.</p>
      {q.error && <Alert tone="destructive">{q.error}</Alert>}
      {q.loading && <p className="text-xs text-muted-foreground">Loading…</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <Card className={`p-4 ${t.href ? "hover:bg-muted/40" : ""}`}>
              <t.icon className="mb-2 h-4 w-4 text-muted-foreground" />
              <p className="text-2xl font-semibold">{q.data?.[t.key]}</p>
              <p className="text-xs text-muted-foreground">{t.label}</p>
              {!t.href && <p className="mt-1 text-[11px] text-muted-foreground">Screen not connected on the demo yet.</p>}
            </Card>
          );
          return t.href ? (
            <Link key={t.key} href={t.href}>
              {body}
            </Link>
          ) : (
            <div key={t.key}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
