"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  ExternalLink,
  MapPin,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { formatDate, timeAgo } from "@/lib/utils";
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
  useToast,
} from "@/components/shared/ui";
import { JobCard, VerificationBadge } from "@/components/shared/JobBits";

export function CompaniesDirectory() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);
  const [query, setQuery] = React.useState("");
  const [industry, setIndustry] = React.useState("");
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);

  const industries = [...new Set(store.companies.map((c) => c.industry))].sort();
  const companies = store.companies.filter((c) => {
    if (verifiedOnly && !c.verified) return false;
    if (industry && c.industry !== industry) return false;
    if (query) {
      const h = `${c.name} ${c.industry} ${c.locations.join(" ")}`.toLowerCase();
      if (!h.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold tracking-tight">Companies hiring on Career141</h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Browse employers, see verification status, locations and open roles. Follow an employer to keep up with new vacancies.
        </p>
      </div>

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, industry or location"
              className="pl-8"
              aria-label="Search companies"
            />
          </div>
          <Select value={industry} onChange={(e) => setIndustry(e.target.value)} className="sm:w-[190px]" aria-label="Industry">
            <option value="">All industries</option>
            {industries.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </Select>
          <label className="flex items-center gap-2 rounded-md border border-border px-3 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
            />
            Verified only
          </label>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {companies.map((company) => {
          const openRoles = store.jobs.filter((j) => j.companyId === company.id && j.publicationState === "Live").length;
          const following = candidate?.followedCompanyIds.includes(company.id);
          return (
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
                      <VerificationBadge companyId={company.id} />
                    </div>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{company.about}</p>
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
                    <span className="font-medium">{openRoles}</span>
                    <span className="text-muted-foreground">open role{openRoles === 1 ? "" : "s"}</span>
                  </span>
                  {candidate && (
                    <button
                      onClick={() => {
                        store.toggleFollowCompany(candidate.id, company.id);
                        toast(following ? `Unfollowed ${company.name}` : `Following ${company.name}`, "info");
                      }}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                        following ? "border-primary bg-primary-soft text-primary" : "border-border text-muted-foreground"
                      }`}
                    >
                      {following ? "Following" : "Follow"}
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {companies.length === 0 && (
        <Card>
          <EmptyState icon={Building2} title="No companies match" description="Try a different industry or clear your search." />
        </Card>
      )}
    </div>
  );
}

export function CompanyProfilePage({ companyId }: { companyId: string }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const company = store.companies.find((c) => c.id === companyId);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);
  if (!company) {
    return (
      <div className="px-4 py-16">
        <EmptyState
          icon={Building2}
          title="Company not found"
          action={<LinkButton href="/companies">Back to directory</LinkButton>}
        />
      </div>
    );
  }
  const jobs = store.jobs.filter((j) => j.companyId === company.id && j.publicationState === "Live");
  const following = candidate?.followedCompanyIds.includes(company.id);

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
              <VerificationBadge companyId={company.id} />
              {candidate && (
                <Button
                  size="sm"
                  variant={following ? "outline" : "secondary"}
                  className="ml-auto"
                  onClick={() => {
                    store.toggleFollowCompany(candidate.id, company.id);
                    toast(following ? "Unfollowed employer" : "Now following this employer", "info");
                  }}
                >
                  {following ? "Following" : "Follow"}
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {company.industry} · {company.locations.join(" · ")}
          </p>
          <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted-foreground">{company.about}</p>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Open roles ({jobs.length})</h2>
            <Link href="/jobs" className="text-xs font-medium text-primary hover:underline">
              Search all jobs
            </Link>
          </div>
          <div className="grid gap-2.5">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
            {jobs.length === 0 && (
              <Card>
                <EmptyState icon={Briefcase} title="No live vacancies right now" description="Follow this employer to hear about new roles." />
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
              <Detail label="Industry" value={company.industry} />
              <Detail label="Locations" value={company.locations.join(", ")} />
              <Detail
                label="Website"
                value={
                  <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                    {company.website.replace("https://", "")} <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                }
              />
              <Detail label="Registration" value={company.registrationNo} />
              <Detail label="On Career141" value={formatDate(company.createdAt)} />
              <Detail
                label="Verification"
                value={
                  <span className="inline-flex items-center gap-1">
                    {company.verified ? <BadgeCheck className="h-3 w-3 text-info" /> : <ShieldAlert className="h-3 w-3 text-warning" />}
                    {company.verificationStatus}
                  </span>
                }
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Hiring activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Live roles</span>
                <span className="font-semibold">{jobs.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Applications received</span>
                <span className="font-semibold">{store.applications.filter((a) => a.companyId === company.id).length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Latest update</span>
                <span className="font-semibold">
                  {jobs[0] ? timeAgo(jobs[0].publishedAt ?? jobs[0].createdAt) : "—"}
                </span>
              </div>
              <div className="flex items-center gap-1 border-t border-border/60 pt-2 text-muted-foreground">
                <Users className="h-3 w-3" /> Team of {company.team.length} on Career141
              </div>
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
