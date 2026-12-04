"use client";

import { JobSearch } from "@/components/shared/JobSearch";

export function CandidateJobsPage() {
  return (
    <JobSearch
      mode="candidate"
      title="Find jobs"
      description="Search by title, skill or company, then narrow with separate filters for function, industry, type, arrangement, location, salary and experience."
    />
  );
}
