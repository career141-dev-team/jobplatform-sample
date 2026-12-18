"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { buttonClass, Card } from "@/components/shared/ui";

/** A signed-in user opened another role's area. */
export function NotAllowed() {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="px-4 py-12">
      <Card className="mx-auto max-w-lg p-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warning-soft text-warning">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="text-base font-semibold">Not allowed</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Your account does not have access to this area.</p>
        {user && (
          <Link href={`/${areaOf(user)}`} className={`${buttonClass("primary", "md")} mt-4`}>
            Go to my area
          </Link>
        )}
      </Card>
    </div>
  );
}
