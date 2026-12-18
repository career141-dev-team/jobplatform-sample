"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowLeft, BadgeCheck, Briefcase, Building2, ExternalLink, MapPin, Search, ShieldAlert } from "lucide-react";
import { getCompany, listCompanies, searchJobs, useLoad, useReference } from "@/lib/public";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LinkButton,
  Select,
} from "@/components/shared/ui";
import { JobCard } from "@/components/shared/JobBits";

const PAGE_SIZE = 12;

function Verified({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge tone="info" className="gap-1">
      <BadgeCheck className="h-3 w-3" /> Verified
    </Badge>
  ) : (
    <Badge tone="muted">Not verified yet</Badge>
  );
}

export function CompaniesDirectory() {
  const reference = useReference();
  const [query, setQuery] = React.useState("");
  const [typed, setTyped] = React.useState("");
  const [industry, setIndustry] = React.useState("");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setQuery(typed.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [typed]);

  const result = useLoad(
    () => listCompanies({ q: query || undefined, industryId: industry || undefined, page, limit: PAGE_SIZE }),
    [query, industry, page],
  );
  const companies = result.data?.items ?? [];
  const total = result.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold tracking-tight">Companies hiring on Career141</h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Browse employers, see verification status, locations and open roles.
        </p>
      </div>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Search company"
              className="pl-8"
              aria-label="Search companies"
            />
          </div>
          <Select
            value={industry}
            onChange={(e) => {
              setIndustry(e.target.value);
              setPage(1);
            }}
            className="sm:w-[190px]"
            aria-label="Industry"
          >
            <option value="">All industries</option>
            {(reference?.industries ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {result.error ? (
        <Card>
          <EmptyState icon={Building2} title="Could not load companies" description="The service did not answer. Please try again." />
        </Card>
      ) : result.loading && !result.data ? (
        <p className="py-10 text-center text-xs text-muted-foreground">Loading companies…</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {companies.map(({ company, openJobs, raw }) => (
            <Card key={company.id} className="flex flex-col">
              <CardContent className="flex-1">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
                    style={{ backgroundColor: company.logoColor }}
                  >
                    {company.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/companies/${company.id}`} className="text-sm font-semibold leading-snug hover:text-primary">
                      {company.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{company.industry}</p>
                    <div className="mt-1">
                      <Verified verified={company.verified} />
                    </div>
                  </div>
                </div>
                {company.about && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{company.about}</p>}
                <div className="mt-2 flex flex-wrap gap-1">
                  {company.locations.slice(0, 3).map((l) => (
                    <Badge key={l} tone="muted" className="gap-1">
                      <MapPin className="h-2.5 w-2.5" /> {l}
                    </Badge>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2">
                  <span className="flex items-center gap-1 text-xs">
                    <Briefcase className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium">{openJobs}</span>
                    <span className="text-muted-foreground">open role{openJobs === 1 ? "" : "s"}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{raw.followers} follower{raw.followers === 1 ? "" : "s"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {!result.loading && !result.error && companies.length === 0 && (
        <Card>
          <EmptyState icon={Building2} title="No companies match" description="Try a different industry or clear your search." />
        </Card>
      )}
      {total > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span>
            Page {page} of {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

export function CompanyProfilePage({ companyId }: { companyId: string }) {
  const loaded = useLoad(() => getCompany(companyId), [companyId]);
  // GET /jobs has no company filter, so the company name is the keyword and the answer is narrowed to this company.
  const name = loaded.data?.company.name;
  const roles = useLoad(
    async () => (name ? (await searchJobs({ chip: [`keyword:${name}`], sort: "newest", limit: 50 })).items.filter((j) => j.companyId === companyId) : []),
    [name, companyId],
  );

  if (loaded.loading) return <p className="px-4 py-16 text-center text-xs text-muted-foreground">Loading company…</p>;
  if (!loaded.data) {
    return (
      <div className="px-4 py-16">
        <EmptyState icon={Building2} title="Company not found" action={<LinkButton href="/companies">Back to directory</LinkButton>} />
      </div>
    );
  }
  const { company, openJobs, followers } = loaded.data;
  const jobs = roles.data ?? [];

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6">
      <Link href="/companies" className="mb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> All companies
      </Link>
      <Card className="overflow-hidden">
        <div className="h-20" style={{ backgroundColor: company.logoColor }} />
        <div className="px-5 pb-4">
          <div className="-mt-7 flex items-end gap-3">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-lg border-4 border-card text-base font-bold text-white"
              style={{ backgroundColor: company.logoColor }}
            >
              {company.initials}
            </span>
            <div className="flex flex-1 flex-wrap items-center gap-2 pb-1">
              <h1 className="text-lg font-semibold tracking-tight">{company.name}</h1>
              <Verified verified={company.verified} />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{[company.industry, ...company.locations].filter(Boolean).join(" · ")}</p>
          {company.about && <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">{company.about}</p>}
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Open roles ({openJobs})</h2>
            <Link href="/jobs" className="text-xs font-medium text-primary hover:underline">
              Search all jobs
            </Link>
          </div>
          <div className="grid gap-2.5">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
            {!roles.loading && jobs.length === 0 && (
              <Card>
                <EmptyState icon={Briefcase} title="No live vacancies right now" description="Check back soon for new roles." />
              </Card>
            )}
          </div>
        </div>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Company details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {company.industry && <Detail label="Industry" value={company.industry} />}
              {company.locations.length > 0 && <Detail label="Locations" value={company.locations.join(", ")} />}
              {company.website && (
                <Detail
                  label="Website"
                  value={
                    <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      {company.website.replace(/^https?:\/\//, "")} <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  }
                />
              )}
              <Detail
                label="Verification"
                value={
                  <span className="inline-flex items-center gap-1">
                    {company.verified ? <BadgeCheck className="h-3 w-3 text-info" /> : <ShieldAlert className="h-3 w-3 text-warning" />}
                    {company.verificationStatus}
                  </span>
                }
              />
              <Detail label="Followers" value={followers} />
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-1.5 last:border-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
