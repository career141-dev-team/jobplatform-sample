"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { JobSearch } from "@/components/shared/JobSearch";

function JobsPageInner() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const collection = params.get("collection") ?? "";
  return (
    <JobSearch
      mode="public"
      initialQuery={q}
      initialCollection={collection}
      title={collection ? `${collection.replace(/-/g, " ")} roles` : "Browse vacancies"}
      description={
        collection
          ? `Live roles in the ${collection.replace(/-/g, " ")} collection. Filter further by function, type, arrangement or location.`
          : undefined
      }
    />
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading jobs…</div>}>
      <JobsPageInner />
    </Suspense>
  );
}
