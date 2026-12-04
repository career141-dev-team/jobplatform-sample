"use client";

import { Suspense } from "react";
import { AuthPage } from "@/components/shared/AuthPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading sign in…</div>}>
      <AuthPage />
    </Suspense>
  );
}
