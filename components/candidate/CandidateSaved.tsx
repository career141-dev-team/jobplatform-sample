"use client";

import Link from "next/link";
import * as React from "react";
import { Bookmark, Building2, Search, Trash2 } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate } from "@/types";
import { formatDate } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  EmptyState,
  LinkButton,
  Tabs,
  useToast,
} from "@/components/shared/ui";
import { JobCard, VerificationBadge } from "@/components/shared/JobBits";

export function CandidateSaved({ candidate }: { candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("jobs");
  const savedJobs = store.jobs.filter((j) => candidate.savedJobIds.includes(j.id));
  const followed = store.companies.filter((c) => candidate.followedCompanyIds.includes(c.id));

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-1">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Saved jobs & searches</h1>
        <p className="text-xs text-muted-foreground">
          Keep a shortlist, rerun saved searches and follow employers you would like to hear from.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "jobs", label: "Saved jobs", count: savedJobs.length },
          { id: "searches", label: "Saved searches", count: candidate.savedSearches.length },
          { id: "employers", label: "Following", count: followed.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "jobs" && (
        <div className="grid gap-2.5 lg:grid-cols-2">
          {savedJobs.map((job) => (
            <div key={job.id}>
              <JobCard job={job} />
              <div className="mt-0.5 flex justify-end px-1">
                <button
                  onClick={() => {
                    store.toggleSaveJob(candidate.id, job.id);
                    toast("Removed from saved jobs", "info");
                  }}
                  className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-2.5 w-2.5" /> Remove
                </button>
              </div>
            </div>
          ))}
          {savedJobs.length === 0 && (
            <Card className="lg:col-span-2">
              <EmptyState
                icon={Bookmark}
                title="No saved jobs yet"
                description="Use the bookmark icon on any job card or job detail page to build your shortlist."
                action={<LinkButton href="/candidate/jobs" size="sm">Find jobs</LinkButton>}
              />
            </Card>
          )}
        </div>
      )}

      {tab === "searches" && (
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {candidate.savedSearches.map((search) => (
            <Card key={search.id} className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold">{search.name}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    “{search.query}” · {search.filterCount} filter{search.filterCount === 1 ? "" : "s"}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Saved {formatDate(search.createdAt)}</p>
                </div>
                <Badge tone="muted">
                  <Search className="mr-1 h-2.5 w-2.5" /> Saved
                </Badge>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Link href={`/candidate/jobs?q=${encodeURIComponent(search.query === "All jobs" ? "" : search.query)}`} className="text-xs font-medium text-primary hover:underline">
                  Run search →
                </Link>
                <button
                  onClick={() => {
                    store.removeSavedSearch(candidate.id, search.id);
                    toast("Saved search removed", "info");
                  }}
                  className="ml-auto text-[11px] text-muted-foreground hover:text-destructive"
                >
                  Delete
                </button>
              </div>
            </Card>
          ))}
          {candidate.savedSearches.length === 0 && (
            <Card className="md:col-span-2 xl:col-span-3">
              <EmptyState
                icon={Search}
                title="No saved searches"
                description="Run a search, then use “Save this search” to keep the keywords and filters for later."
                action={<LinkButton href="/candidate/jobs" size="sm">Start a search</LinkButton>}
              />
            </Card>
          )}
        </div>
      )}

      {tab === "employers" && (
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {followed.map((company) => {
            const roles = store.jobs.filter((j) => j.companyId === company.id && j.publicationState === "Live").length;
            return (
              <Card key={company.id} className="p-3.5">
                <div className="flex items-start gap-2.5">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded text-xs font-bold text-white"
                    style={{ backgroundColor: company.logoColor }}
                  >
                    {company.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/companies/${company.id}`} className="text-xs font-semibold hover:text-primary">
                      {company.name}
                    </Link>
                    <div className="mt-0.5">
                      <VerificationBadge companyId={company.id} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{roles} live role{roles === 1 ? "" : "s"}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full"
                  onClick={() => {
                    store.toggleFollowCompany(candidate.id, company.id);
                    toast("Unfollowed employer", "info");
                  }}
                >
                  Unfollow
                </Button>
              </Card>
            );
          })}
          {followed.length === 0 && (
            <Card className="md:col-span-2 xl:col-span-3">
              <EmptyState
                icon={Building2}
                title="Not following any employers"
                description="Follow an employer from the companies directory to see their new roles first."
                action={<LinkButton href="/candidate/companies" size="sm">Browse companies</LinkButton>}
              />
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
