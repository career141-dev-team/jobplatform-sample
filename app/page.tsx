"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { matchCandidateToJob } from "@/lib/matching";
import { Badge, Card, CardContent, LinkButton, buttonClass } from "@/components/shared/ui";
import { CompanyBadge, JobCard } from "@/components/shared/JobBits";
import { CollectionStrip } from "@/components/shared/JobSearch";
import { COUNTRIES } from "@/lib/utils";

export default function HomePage() {
  const store = usePlatformStore();
  const [query, setQuery] = React.useState("");
  const navigate = (q: string) => {
    window.location.href = `/jobs${q ? `?q=${encodeURIComponent(q)}` : ""}`;
  };

  const liveJobs = store.jobs.filter((j) => j.publicationState === "Live");
  const featured = liveJobs.filter((j) => j.featured).slice(0, 3);
  const latest = [...liveJobs]
    .sort((a, b) => +new Date(b.publishedAt ?? b.createdAt) - +new Date(a.publishedAt ?? a.createdAt))
    .slice(0, 6);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);
  const companies = store.companies.filter((c) => store.jobs.some((j) => j.companyId === c.id && j.publicationState === "Live"));
  const totalApplications = store.applications.length;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute -right-24 -top-32 hidden select-none text-[520px] font-bold leading-none tracking-[-0.08em] text-foreground/[0.025] sm:block"
          aria-hidden
        >
          141
        </div>
        <div className="relative mx-auto grid max-w-[1240px] items-start gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="micro-label flex items-center gap-2">
              <span className="h-px w-8 bg-accent" />
              Sri Lanka&apos;s explainable job marketplace
            </p>
            <h1 className="mt-4 max-w-[15ch] text-[38px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[56px]">
              Find work that fits.
            </h1>
            <p className="mt-4 max-w-[52ch] text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">
              Every vacancy shows requirement-by-requirement evidence — what you meet, what needs context and what is still unknown.
              No hidden score decides for you.
            </p>

            <div className="mt-7 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && navigate(query)}
                  placeholder="Job title, skill, company or location"
                  className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-[13px] text-foreground outline-none transition placeholder:text-muted-foreground/60 hover:border-muted-foreground/40 focus:border-foreground/40 focus:ring-2 focus:ring-ring/15"
                  aria-label="Search jobs"
                />
              </div>
              <button onClick={() => navigate(query)} className={buttonClass("primary", "lg", "h-11 shrink-0 px-5")}>
                Search jobs <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">Popular</span>
              {["Procurement", "React", "Automotive", "Accounting", "Island Wide"].map((term) => (
                <button
                  key={term}
                  onClick={() => navigate(term)}
                  className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition hover:border-muted-foreground/30 hover:text-foreground"
                >
                  {term}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-accent" /> Verified employers only
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> Immutable application snapshots
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-accent" /> Salaries in {COUNTRIES[store.country].currency}
              </span>
            </div>
          </div>

          {/* Market pulse panel */}
          <div className="rounded-xl border border-border bg-card shadow-soft">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-[12px] font-semibold tracking-[-0.01em]">Market pulse</p>
              <span className="flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                </span>
                Live
              </span>
            </div>
            <div className="divide-y divide-border">
              {[
                { label: "Live vacancies", value: liveJobs.length, icon: Briefcase, href: "/jobs" },
                { label: "Verified employers", value: store.companies.filter((c) => c.verified).length, icon: BadgeCheck, href: "/companies" },
                { label: "Applications submitted", value: totalApplications, icon: Users, href: "/auth?intent=candidate" },
                { label: "Districts covered", value: 4, icon: MapPin, href: "/jobs" },
              ].map((stat) => (
                <Link
                  key={stat.label}
                  href={stat.href}
                  className="group flex items-center gap-3 px-4 py-3 transition hover:bg-muted/40"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition group-hover:text-foreground">
                    <stat.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex-1 text-[12px] text-muted-foreground">{stat.label}</span>
                  <span className="tnum text-[18px] font-semibold tracking-[-0.02em]">{stat.value}</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 transition group-hover:text-muted-foreground" />
                </Link>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2.5">
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Showing {COUNTRIES[store.country].label} · {COUNTRIES[store.country].currency}
              </p>
              <Link href="/auth?intent=employer" className="text-[10px] font-medium text-foreground hover:underline">
                Hiring? Post a role
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        {/* Collections */}
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="micro-label">Opportunity collections</p>
              <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">Routes into work, not just search results</h2>
            </div>
            <Link href="/jobs" className="shrink-0 text-[11px] font-medium text-muted-foreground hover:text-foreground">
              Browse all
            </Link>
          </div>
          <CollectionStrip onSelect={(c) => (window.location.href = `/jobs?collection=${encodeURIComponent(c)}`)} />
        </section>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {/* Recommended */}
            <section>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <p className="micro-label">{candidate ? "Ranked for you" : "Featured"}</p>
                  <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">
                    {candidate ? `Recommended for ${candidate.name.split(" ")[0]}` : "Roles worth a closer look"}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {candidate
                      ? "Ordered by explained requirement alignment — never a hidden score."
                      : "Selected by employers across logistics, technology and financial services."}
                  </p>
                </div>
                <Link
                  href="/jobs"
                  className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  All jobs <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid gap-2">
                {(candidate
                  ? [...liveJobs]
                      .sort((a, b) => matchCandidateToJob(b, candidate).score - matchCandidateToJob(a, candidate).score)
                      .slice(0, 4)
                  : featured
                ).map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    matchScore={candidate ? matchCandidateToJob(job, candidate).score : undefined}
                  />
                ))}
              </div>
            </section>

            {/* Employer CTA — a rule, not another card */}
            <section className="mt-8 rounded-xl border border-foreground/10 bg-foreground px-5 py-5 text-background">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-background">
                    <Zap className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold tracking-[-0.01em]">Hiring? Publish in minutes, not weeks.</p>
                    <p className="mt-1 max-w-[58ch] text-[11px] leading-relaxed text-background/65">
                      Build a vacancy in four steps, pay securely and go live immediately. No admin approval queue. Invoices are
                      generated automatically, and first CV views or downloads notify candidates once.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    href="/auth?intent=employer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-background px-3.5 text-[12px] font-medium text-foreground transition hover:bg-background/90"
                  >
                    Post a vacancy <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/companies"
                    className="inline-flex h-9 items-center rounded-md border border-white/15 px-3.5 text-[12px] font-medium text-background transition hover:bg-white/10"
                  >
                    See who is hiring
                  </Link>
                </div>
              </div>
            </section>

            {/* Latest */}
            <section className="mt-8">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <p className="micro-label">Just published</p>
                  <h2 className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">Latest vacancies</h2>
                </div>
                <Link href="/jobs" className="text-[11px] font-medium text-muted-foreground hover:text-foreground">
                  View all {liveJobs.length}
                </Link>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {latest.slice(0, 4).map((job) => (
                  <JobCard key={job.id} job={job} compact />
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <p className="text-[12px] font-semibold tracking-[-0.01em]">Why Career141</p>
              </div>
              <ul className="divide-y divide-border/70">
                {[
                  { icon: Sparkles, title: "Explainable matching", body: "Meets, relevant evidence, unknown or below requirement — with the source." },
                  { icon: Zap, title: "Instant publishing", body: "Paid vacancies go live immediately, with an invoice in Billing." },
                  { icon: BadgeCheck, title: "Verification, not gatekeeping", body: "The badge reflects KYC. It never blocks a paid posting." },
                  { icon: CheckCircle2, title: "Immutable snapshots", body: "Later CV edits never rewrite what you already submitted." },
                ].map((item) => (
                  <li key={item.title} className="flex gap-2.5 px-4 py-3">
                    <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <div>
                      <p className="text-[11px] font-medium">{item.title}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-[12px] font-semibold tracking-[-0.01em]">Employers hiring</p>
                <Link href="/companies" className="text-[10px] text-muted-foreground hover:text-foreground">
                  Directory
                </Link>
              </div>
              <div className="p-1.5">
                {companies.slice(0, 5).map((company) => {
                  const open = liveJobs.filter((j) => j.companyId === company.id).length;
                  return (
                    <Link
                      key={company.id}
                      href={`/companies/${company.id}`}
                      className="flex items-center gap-2.5 rounded-md px-2 py-2 transition hover:bg-muted"
                    >
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[10px] font-bold text-white ring-1 ring-inset ring-black/10"
                        style={{ backgroundColor: company.logoColor }}
                      >
                        {company.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-medium">{company.name}</span>
                        <span className="tnum block text-[10px] text-muted-foreground">
                          {open} open role{open === 1 ? "" : "s"}
                        </span>
                      </span>
                      {company.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-accent" />}
                    </Link>
                  );
                })}
              </div>
            </div>

            <Card className="bg-muted/30">
              <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
                <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                  <Building2 className="h-3.5 w-3.5" /> Phase 2 preview
                </p>
                Pipeline stages, interviews, offers and time-to-hire metrics unlock in the employer workspace.
                <button
                  onClick={() => {
                    store.setPhase(2);
                    store.signInEmployer("ceylon-logistics");
                    window.location.href = "/employer/applications";
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground"
                >
                  Open ATS preview <ArrowRight className="h-3 w-3" />
                </button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
