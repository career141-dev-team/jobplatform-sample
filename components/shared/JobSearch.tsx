"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  ChevronDown,
  Clock,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate, Collection, EmploymentType, Job, WorkArrangement } from "@/types";
import { cn, COUNTRIES, formatDate, formatSalary, money, timeAgo } from "@/lib/utils";
import { matchCandidateToJob } from "@/lib/matching";
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Field,
  Input,
  Select,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { JobCard, MatchTable } from "@/components/shared/JobBits";

const JOB_FUNCTIONS = ["Accounting", "Procurement", "IT & Software", "Automotive", "Banking", "Hospitality", "Marketing"];
const INDUSTRIES = [
  "Transport & Logistics",
  "IT & Software",
  "Automotive",
  "Banking & Finance",
  "Hospitality",
  "Conglomerate",
];
const EMPLOYMENT_TYPES: EmploymentType[] = ["Full-time", "Part-time", "Internship", "Contract"];
const ARRANGEMENTS: WorkArrangement[] = ["Onsite", "Hybrid", "Remote"];
const COLLECTIONS: Collection[] = ["Fresh Graduates", "Return-to-Work", "Disability-Inclusive", "Forces Transition"];
const PROVINCES = ["Western", "Central", "Southern", "North Western"];

export interface SearchFilters {
  q: string;
  functions: string[];
  industries: string[];
  types: EmploymentType[];
  arrangements: WorkArrangement[];
  collections: Collection[];
  province: string;
  district: string;
  city: string;
  islandWide: boolean;
  salaryMin: number;
  experienceBand: string;
  company: string;
  sort: "relevance" | "newest" | "salary";
}

export const emptyFilters: SearchFilters = {
  q: "",
  functions: [],
  industries: [],
  types: [],
  arrangements: [],
  collections: [],
  province: "",
  district: "",
  city: "",
  islandWide: true,
  salaryMin: 0,
  experienceBand: "any",
  company: "",
  sort: "relevance",
};

function activeFilterCount(f: SearchFilters) {
  return [
    f.functions.length,
    f.industries.length,
    f.types.length,
    f.arrangements.length,
    f.collections.length,
    f.province ? 1 : 0,
    f.district ? 1 : 0,
    f.city ? 1 : 0,
    f.salaryMin ? 1 : 0,
    f.experienceBand !== "any" ? 1 : 0,
    f.company ? 1 : 0,
  ].reduce((a, b) => a + b, 0);
}

const experienceBands: Record<string, (min: number) => boolean> = {
  any: () => true,
  entry: (min) => min <= 1,
  mid: (min) => min >= 2 && min <= 4,
  senior: (min) => min >= 5 && min <= 7,
  manager: (min) => min >= 8,
};

export function JobSearch({
  mode,
  initialQuery = "",
  initialCollection,
  title = "Find your next role",
  description,
}: {
  mode: "public" | "candidate";
  initialQuery?: string;
  initialCollection?: string;
  title?: string;
  description?: string;
}) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [filters, setFilters] = React.useState<SearchFilters>({ ...emptyFilters, q: initialQuery });
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [searchName, setSearchName] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);
  const savedSearchState = candidate?.savedSearches ?? [];

  React.useEffect(() => {
    setFilters((f) => ({
      ...f,
      q: initialQuery,
      collections: initialCollection ? [initialCollection as Collection] : f.collections,
    }));
  }, [initialQuery, initialCollection]);

  React.useEffect(() => {
    if (initialQuery || initialCollection) return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") ?? "";
    const collection = params.get("collection") ?? "";
    if (q || collection) {
      setFilters((f) => ({
        ...f,
        q,
        collections: collection ? [collection as Collection] : f.collections,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const liveJobs = store.jobs.filter((j) => j.publicationState === "Live");
  const results = React.useMemo(() => {
    const query = filters.q.trim().toLowerCase();
    const filtered = liveJobs.filter((job) => {
      const company = store.companies.find((c) => c.id === job.companyId);
      const haystack = [
        job.title,
        job.description,
        job.jobFunction,
        job.industry,
        company?.name ?? "",
        ...job.requiredSkills,
        ...job.preferredSkills,
        job.location.city,
        job.location.district,
      ]
        .join(" ")
        .toLowerCase();
      if (query && !haystack.includes(query)) return false;
      if (filters.functions.length && !filters.functions.includes(job.jobFunction)) return false;
      if (filters.industries.length && !filters.industries.includes(job.industry)) return false;
      if (filters.types.length && !filters.types.includes(job.employmentType)) return false;
      if (filters.arrangements.length && !filters.arrangements.includes(job.workArrangement)) return false;
      if (filters.collections.length && !job.collections.some((c) => filters.collections.includes(c))) return false;
      if (filters.province && job.location.province !== filters.province) return false;
      if (filters.district && job.location.district !== filters.district) return false;
      if (filters.city && job.location.city !== filters.city) return false;
      if (!filters.islandWide && job.location.islandWide) return false;
      if (filters.salaryMin && job.salary.max < filters.salaryMin) return false;
      if (!experienceBands[filters.experienceBand]?.(job.experience.min)) return false;
      if (filters.company) {
        const name = company?.name.toLowerCase() ?? "";
        if (!name.includes(filters.company.toLowerCase())) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (filters.sort === "newest") {
        return +new Date(b.publishedAt ?? b.createdAt) - +new Date(a.publishedAt ?? a.createdAt);
      }
      if (filters.sort === "salary") return b.salary.max - a.salary.max;
      if (candidate) {
        return matchCandidateToJob(b, candidate).score - matchCandidateToJob(a, candidate).score;
      }
      return b.views - a.views;
    });
  }, [liveJobs, filters, store.companies, candidate]);

  const districts = React.useMemo(() => {
    const set = new Set(liveJobs.filter((j) => !filters.province || j.location.province === filters.province).map((j) => j.location.district));
    return [...set].sort();
  }, [liveJobs, filters.province]);

  const cities = React.useMemo(() => {
    const set = new Set(
      liveJobs
        .filter((j) => !filters.district || j.location.district === filters.district)
        .map((j) => j.location.city)
        .filter((c) => c.toLowerCase() !== "island wide"),
    );
    return [...set].sort();
  }, [liveJobs, filters.district]);

  React.useEffect(() => {
    if (selectedId && results.some((r) => r.id === selectedId)) return;
    setSelectedId(results[0]?.id ?? null);
  }, [results, selectedId]);

  const toggleArray = <K extends keyof SearchFilters>(key: K, value: string) =>
    setFilters((prev) => {
      const arr = prev[key] as unknown as string[];
      const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
      return { ...prev, [key]: next } as SearchFilters;
    });

  const count = activeFilterCount(filters);
  const selected = results.find((j) => j.id === selectedId) ?? results[0] ?? null;

  const saveSearch = () => {
    if (!candidate) return;
    if (!searchName.trim()) {
      toast("Give your search a name first", "error");
      return;
    }
    store.saveSearch(candidate.id, searchName.trim(), filters.q || "All jobs", count);
    setSaveOpen(false);
    setSearchName("");
    toast(`Search "${searchName.trim()}" saved. Find it under Saved Jobs.`);
  };

  const selectJob = (job: Job) => {
    setSelectedId(job.id);
    if (window.matchMedia("(max-width: 1279px)").matches) setPreviewOpen(true);
  };

  const filterPanel = (
    <FilterPanel
      filters={filters}
      setFilters={setFilters}
      toggleArray={toggleArray}
      districts={districts}
      cities={cities}
      count={count}
      mode={mode}
      onSave={() => setSaveOpen(true)}
    />
  );

  const detailHref = selected
    ? mode === "candidate"
      ? `/candidate/jobs/${selected.id}`
      : `/jobs/${selected.id}`
    : "/jobs";

  return (
    <div className="px-4 py-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.03em] sm:text-[26px]">{title}</h1>
          <p className="mt-1 max-w-[70ch] text-[12px] leading-relaxed text-muted-foreground">
            {description ?? `${results.length} live vacancies across Sri Lanka. Filter by function, industry, arrangement and location.`}
          </p>
        </div>
        {mode === "candidate" && (
          <button onClick={() => setSaveOpen(true)} className={buttonClass("outline", "sm", "shrink-0")}>
            <Bookmark className="h-3.5 w-3.5" /> Save search
          </button>
        )}
      </div>

      {/* Search bar */}
      <div className="mb-4 flex flex-col gap-2 rounded-xl border border-border bg-card p-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="Job title, skill, company or keyword"
            className="h-9 border-0 bg-transparent pl-9 shadow-none hover:border-0 focus:ring-0"
            aria-label="Search jobs"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setDrawerOpen(true)}>
            <Filter className="h-3.5 w-3.5" /> Filters
            {count > 0 && <span className="tnum rounded bg-foreground px-1.5 text-[10px] font-semibold text-background">{count}</span>}
          </Button>
          <Select
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as SearchFilters["sort"] }))}
            className="h-8 w-[150px] border-0 bg-muted text-[11px] shadow-none sm:w-[170px]"
            aria-label="Sort results"
          >
            <option value="relevance">Most relevant</option>
            <option value="newest">Newest first</option>
            <option value="salary">Highest salary</option>
          </Select>
        </div>
      </div>

      {mode === "candidate" && savedSearchState.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="micro-label">Saved</span>
          {savedSearchState.map((s) => (
            <button
              key={s.id}
              onClick={() => setFilters((f) => ({ ...f, q: s.query === "All jobs" ? "" : s.query }))}
              className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition hover:border-muted-foreground/30 hover:text-foreground"
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[236px_minmax(0,1fr)_minmax(340px,380px)]">
        {/* Filter rail */}
        <aside className="scrollbar-thin sticky top-[4.5rem] hidden max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-1 xl:block">
          <div className="mb-3 flex items-center justify-between">
            <p className="micro-label flex items-center gap-1.5">
              <SlidersHorizontal className="h-3 w-3" /> Filters
            </p>
            <button
              onClick={() => setFilters({ ...emptyFilters, q: filters.q })}
              className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground transition hover:text-foreground"
            >
              <RotateCcw className="h-2.5 w-2.5" /> Reset
            </button>
          </div>
          {filterPanel}
        </aside>

        {/* Results list */}
        <div className="min-w-0">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              <span className="tnum font-semibold text-foreground">{results.length}</span> job{results.length === 1 ? "" : "s"}
              {filters.q && <span> for “{filters.q}”</span>}
            </p>
            {count > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {filters.functions.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("functions", v)} />
                ))}
                {filters.industries.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("industries", v)} />
                ))}
                {filters.types.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("types", v)} />
                ))}
                {filters.arrangements.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("arrangements", v)} />
                ))}
                {filters.collections.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("collections", v)} />
                ))}
                {(filters.district || filters.city) && (
                  <FilterChip
                    label={[filters.city, filters.district].filter(Boolean).join(", ")}
                    onRemove={() => setFilters((f) => ({ ...f, city: "", district: "" }))}
                  />
                )}
              </div>
            )}
          </div>

          {results.length === 0 ? (
            <Card>
              <EmptyState
                icon={Search}
                title="No vacancies match those filters"
                description="Try removing a filter, widening the location or searching a different skill."
                action={
                  <Button variant="outline" size="sm" onClick={() => setFilters({ ...emptyFilters })}>
                    Reset all filters
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid gap-2">
              {results.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  compact
                  active={selected?.id === job.id}
                  onSelect={() => selectJob(job)}
                  matchScore={candidate ? matchCandidateToJob(job, candidate).score : undefined}
                />
              ))}
            </div>
          )}
        </div>

        {/* Preview pane */}
        <aside className="scrollbar-thin sticky top-[4.5rem] hidden max-h-[calc(100vh-5.5rem)] overflow-y-auto xl:block">
          {selected ? (
            <JobPreview job={selected} candidate={candidate} href={detailHref} mode={mode} />
          ) : (
            <Card>
              <EmptyState icon={Briefcase} title="Select a vacancy" description="Pick a role to preview the details and your match evidence." />
            </Card>
          )}
        </aside>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filters"
        description={`${results.length} matching vacancies`}
        side="left"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setFilters({ ...emptyFilters, q: filters.q })}>
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setDrawerOpen(false)}>
              Show {results.length} jobs
            </Button>
          </div>
        }
      >
        {filterPanel}
      </Drawer>

      <Drawer
        open={previewOpen && Boolean(selected)}
        onClose={() => setPreviewOpen(false)}
        title="Vacancy preview"
        description={selected ? `${results.length} roles in this search` : undefined}
      >
        {selected && <JobPreview job={selected} candidate={candidate} href={detailHref} mode={mode} embedded />}
      </Drawer>

      {saveOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setSaveOpen(false)} />
          <Card className="relative z-10 w-full max-w-sm p-5 shadow-pop animate-slide-up">
            <p className="text-sm font-semibold tracking-[-0.01em]">Save this search</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              We keep your keywords and {count} active filter{count === 1 ? "" : "s"} so you can rerun them.
            </p>
            <Field label="Search name" required className="mt-3">
              <Input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="e.g. Senior procurement · Colombo" />
            </Field>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSaveOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={saveSearch}>
                Save search
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function JobPreview({
  job,
  candidate,
  href,
  mode,
  embedded,
}: {
  job: Job;
  candidate: Candidate | undefined;
  href: string;
  mode: "public" | "candidate";
  embedded?: boolean;
}) {
  const store = usePlatformStore();
  const country = store.country;
  const company = store.companies.find((c) => c.id === job.companyId);
  const match = candidate ? matchCandidateToJob(job, candidate) : null;
  const topRows = match?.rows.slice(0, 4) ?? [];

  return (
    <div className={cn("space-y-3", !embedded && "rounded-xl border border-border bg-card p-4 shadow-soft")}>
      <div className="flex items-start gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ring-1 ring-inset ring-black/10"
          style={{ backgroundColor: company?.logoColor ?? "#0f766e" }}
        >
          {company?.initials ?? "C"}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="truncate text-[12px] font-medium text-foreground/80">{company?.name}</p>
            {company?.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-accent" />}
          </div>
          <h2 className="mt-0.5 text-[17px] font-semibold leading-snug tracking-[-0.02em]">{job.title}</h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3" /> {job.location.islandWide ? "Island Wide" : job.location.city}
        </span>
        <span aria-hidden className="text-border">·</span>
        <span>{job.workArrangement}</span>
        <span aria-hidden className="text-border">·</span>
        <span>{job.employmentType}</span>
        <span aria-hidden className="text-border">·</span>
        <span className="inline-flex items-center gap-1">
          <Users className="h-3 w-3" /> {job.headcount} opening{job.headcount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5">
        <div>
          <p className="micro-label">Monthly salary</p>
          <p className="tnum mt-0.5 text-[13px] font-semibold">{formatSalary(job, country)}</p>
        </div>
        <div className="text-right">
          <p className="micro-label">Closing</p>
          <p className="tnum mt-0.5 text-[11px] text-muted-foreground">{formatDate(job.deadline)}</p>
        </div>
      </div>

      <p className="line-clamp-4 text-[11px] leading-relaxed text-muted-foreground">{job.description}</p>

      <div>
        <p className="micro-label mb-1.5">Required skills</p>
        <div className="flex flex-wrap gap-1">
          {job.requiredSkills.slice(0, 5).map((s) => (
            <span key={s} className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] text-foreground/80">
              {s}
            </span>
          ))}
        </div>
      </div>

      {match ? (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="micro-label flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-accent" /> How you match
            </p>
            <span
              className={cn(
                "tnum rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                match.score >= 70
                  ? "border-accent/25 bg-accent/10 text-accent"
                  : "border-warning/25 bg-warning-soft text-warning",
              )}
            >
              {match.score}%
            </span>
          </div>
          <MatchTable rows={topRows} title="Top requirements" compact />
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {match.meets} of {match.rows.length} requirements evidenced · no automatic rejection.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
          <Link href="/auth?intent=candidate" className="font-medium text-foreground underline decoration-border underline-offset-2">
            Sign in as a candidate
          </Link>{" "}
          to see requirement-by-requirement evidence for this role.
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <Link href={href} className={buttonClass("primary", "md", "flex-1")}>
          View full role <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        {mode === "candidate" && (
          <Link href="/candidate/saved" className={buttonClass("outline", "md", "px-3")} aria-label="Saved jobs">
            <Bookmark className="h-4 w-4" />
          </Link>
        )}
      </div>
      <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Clock className="h-2.5 w-2.5" /> Posted {timeAgo(job.publishedAt ?? job.createdAt)} · {job.views} views
      </p>
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-foreground/80">
      {label}
      <button onClick={onRemove} aria-label={`Remove ${label} filter`} className="text-muted-foreground hover:text-foreground">
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  );
}

function FilterPanel({
  filters,
  setFilters,
  toggleArray,
  districts,
  cities,
  count,
  mode,
  onSave,
}: {
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  toggleArray: (key: keyof SearchFilters, value: string) => void;
  districts: string[];
  cities: string[];
  count: number;
  mode: "public" | "candidate";
  onSave: () => void;
}) {
  const country = usePlatformStore((s) => s.country);
  return (
    <div className="space-y-1">
      <FilterGroup title="Job function">
        {JOB_FUNCTIONS.map((f) => (
          <FilterCheck key={f} checked={filters.functions.includes(f)} onChange={() => toggleArray("functions", f)} label={f} />
        ))}
      </FilterGroup>
      <FilterGroup title="Industry">
        {INDUSTRIES.map((f) => (
          <FilterCheck key={f} checked={filters.industries.includes(f)} onChange={() => toggleArray("industries", f)} label={f} />
        ))}
      </FilterGroup>
      <FilterGroup title="Employment type">
        {EMPLOYMENT_TYPES.map((f) => (
          <FilterCheck key={f} checked={filters.types.includes(f)} onChange={() => toggleArray("types", f)} label={f} />
        ))}
      </FilterGroup>
      <FilterGroup title="Work arrangement">
        {ARRANGEMENTS.map((f) => (
          <FilterCheck key={f} checked={filters.arrangements.includes(f)} onChange={() => toggleArray("arrangements", f)} label={f} />
        ))}
      </FilterGroup>
      <FilterGroup title="Location">
        <div className="space-y-2">
          <Select
            value={filters.province}
            onChange={(e) => setFilters((f) => ({ ...f, province: e.target.value, district: "", city: "" }))}
            aria-label="Province"
            className="h-8 text-[11px]"
          >
            <option value="">All provinces</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p} Province
              </option>
            ))}
          </Select>
          <Select
            value={filters.district}
            onChange={(e) => setFilters((f) => ({ ...f, district: e.target.value, city: "" }))}
            aria-label="District"
            className="h-8 text-[11px]"
          >
            <option value="">All districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select
            value={filters.city}
            onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
            aria-label="City"
            className="h-8 text-[11px]"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={filters.islandWide}
              onChange={(e) => setFilters((f) => ({ ...f, islandWide: e.target.checked }))}
              className="h-3.5 w-3.5 rounded accent-[hsl(var(--accent))]"
            />
            Include Island Wide roles
          </label>
        </div>
      </FilterGroup>
      <FilterGroup title="Minimum salary">
        <Select
          value={String(filters.salaryMin)}
          onChange={(e) => setFilters((f) => ({ ...f, salaryMin: Number(e.target.value) }))}
          aria-label="Minimum salary"
          className="h-8 text-[11px]"
        >
          <option value="0">Any salary</option>
          {[75000, 100000, 150000, 200000, 300000].map((v) => (
            <option key={v} value={v}>
              {money(v, country)} +
            </option>
          ))}
        </Select>
        <p className="mt-1 text-[10px] text-muted-foreground">Shown in {COUNTRIES[country].currency}, monthly.</p>
      </FilterGroup>
      <FilterGroup title="Experience required">
        <Select
          value={filters.experienceBand}
          onChange={(e) => setFilters((f) => ({ ...f, experienceBand: e.target.value }))}
          aria-label="Experience band"
          className="h-8 text-[11px]"
        >
          <option value="any">Any experience</option>
          <option value="entry">Entry (0–1 years)</option>
          <option value="mid">Mid (2–4 years)</option>
          <option value="senior">Senior (5–7 years)</option>
          <option value="manager">Manager (8+ years)</option>
        </Select>
      </FilterGroup>
      <FilterGroup title="Opportunity collections">
        {COLLECTIONS.map((c) => (
          <FilterCheck key={c} checked={filters.collections.includes(c)} onChange={() => toggleArray("collections", c)} label={c} />
        ))}
      </FilterGroup>
      <FilterGroup title="Company">
        <Input
          value={filters.company}
          onChange={(e) => setFilters((f) => ({ ...f, company: e.target.value }))}
          placeholder="Employer name"
          className="h-8 text-[11px]"
          aria-label="Company filter"
        />
      </FilterGroup>
      {count > 0 && (
        <button
          onClick={() => setFilters({ ...emptyFilters, q: filters.q })}
          className="mt-2 w-full rounded-md border border-border py-1.5 text-[11px] text-muted-foreground transition hover:text-foreground"
        >
          Reset {count} filter{count === 1 ? "" : "s"}
        </button>
      )}
      {mode === "candidate" && (
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={onSave}>
          <Bookmark className="h-3 w-3" /> Save this search
        </Button>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(true);
  return (
    <div className="border-b border-border/70 py-2.5 last:border-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-[11px] font-semibold text-foreground"
      >
        {title}
        <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="mt-2 space-y-1.5">{children}</div>}
    </div>
  );
}

function FilterCheck({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground transition hover:text-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-3.5 w-3.5 rounded border-input accent-[hsl(var(--accent))]"
      />
      {label}
    </label>
  );
}

export function CollectionStrip({ onSelect }: { onSelect?: (c: Collection) => void }) {
  const jobs = usePlatformStore((s) => s.jobs.filter((j) => j.publicationState === "Live"));
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {COLLECTIONS.map((c, i) => {
        const Icon = [Sparkles, Briefcase, MapPin, Wallet][i] ?? Briefcase;
        const count = jobs.filter((j) => j.collections.includes(c)).length;
        return (
          <button
            key={c}
            onClick={() => onSelect?.(c)}
            className="group rounded-xl border border-border bg-card p-3 text-left transition hover:border-muted-foreground/30 hover:shadow-soft"
          >
            <Icon className="h-4 w-4 text-accent" />
            <p className="mt-2 text-[12px] font-semibold">{c}</p>
            <p className="tnum text-[10px] text-muted-foreground">
              {count} live role{count === 1 ? "" : "s"}
            </p>
          </button>
        );
      })}
    </div>
  );
}
