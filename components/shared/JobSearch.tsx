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
import type { EmploymentType, Job, WorkArrangement } from "@/types";
import { createSavedSearch, errorText, listSavedSearches } from "@/lib/candidate";
import { cn, COUNTRIES, formatDate, formatSalary, money, timeAgo } from "@/lib/utils";
import { isPublicJob, loadChildren, loadReference, searchJobs, TYPE_CODES, useLoad, WORKPLACE_CODES, type Place, type PublicJob, type Reference } from "@/lib/public";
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
import { JobCard } from "@/components/shared/JobBits";

const EMPLOYMENT_TYPES: EmploymentType[] = ["Full-time", "Part-time", "Internship", "Contract"];
const ARRANGEMENTS: WorkArrangement[] = ["Onsite", "Hybrid", "Remote"];
const PAGE_SIZE = 20;

// Lists of ids come from the reference endpoints (functions, industries, collections slugs, places).
export interface SearchFilters {
  q: string;
  functions: string[];
  industries: string[];
  types: EmploymentType[];
  arrangements: WorkArrangement[];
  collections: string[];
  province: string;
  district: string;
  city: string;
  salaryMin: number;
  sort: "relevance" | "newest";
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
  salaryMin: 0,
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
  ].reduce((a, b) => a + b, 0);
}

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
  const [savedVersion, setSavedVersion] = React.useState(0);
  const saved = useLoad(() => (mode === "candidate" ? listSavedSearches() : Promise.resolve(null)), [mode, savedVersion]);
  const savedSearchState = saved.data?.items ?? [];

  React.useEffect(() => {
    setFilters((f) => ({
      ...f,
      q: initialQuery,
      collections: initialCollection ? [initialCollection] : f.collections,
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
        collections: collection ? [collection] : f.collections,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reference = useLoad(loadReference, []).data;
  const [page, setPage] = React.useState(1);
  const [districts, setDistricts] = React.useState<Place[]>([]);
  const [cities, setCities] = React.useState<Place[]>([]);

  // Province -> districts -> cities from /reference/locations
  React.useEffect(() => {
    setDistricts([]);
    if (filters.province) void loadChildren(filters.province).then(setDistricts);
  }, [filters.province]);
  React.useEffect(() => {
    setCities([]);
    if (filters.district) void loadChildren(filters.district).then(setCities);
  }, [filters.district]);

  // Any change of filter goes back to the first page.
  React.useEffect(() => setPage(1), [filters]);

  // Typing in the box needs a moment, so the call waits briefly.
  const [debounced, setDebounced] = React.useState(filters);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(filters), 300);
    return () => clearTimeout(t);
  }, [filters]);
  const result = useLoad(() => {
    const d = debounced;
    const q = d.q.trim();
    return searchJobs({
      chip: q ? [`keyword:${q}`] : undefined,
      locationId: d.city || d.district || d.province || undefined,
      salaryMin: d.salaryMin || undefined,
      employmentType: d.types.map((t) => TYPE_CODES[t]),
      workplaceType: d.arrangements.map((a) => WORKPLACE_CODES[a]),
      industryId: d.industries,
      jobFunctionId: d.functions,
      collection: d.collections[0],
      sort: q ? d.sort : "newest",
      page,
      limit: PAGE_SIZE,
    });
  }, [debounced, page]);
  const results: PublicJob[] = React.useMemo(() => result.data?.items ?? [], [result.data]);
  const total = result.data?.total ?? 0;
  const names = React.useMemo(() => nameLookup(reference, districts, cities), [reference, districts, cities]);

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

  // Saved on the API as a job alert. Only the keyword is kept; the other filters are not part of a saved search yet (see GAPS).
  const saveSearch = async () => {
    if (!searchName.trim()) {
      toast("Give your search a name first", "error");
      return;
    }
    try {
      await createSavedSearch(searchName.trim(), filters.q.trim() ? { chip: [`keyword:${filters.q.trim()}`] } : {});
    } catch (e) {
      toast(errorText(e), "error");
      return;
    }
    setSaveOpen(false);
    setSearchName("");
    setSavedVersion((v) => v + 1);
    toast(`Search "${searchName.trim()}" saved as a job alert.`);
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
      reference={reference}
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
            {description ?? `${total} live vacancies. Filter by function, industry, arrangement and location.`}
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
          </Select>
        </div>
      </div>

      {mode === "candidate" && savedSearchState.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="micro-label">Saved</span>
          {savedSearchState.map((s) => (
            <button
              key={s.id}
              onClick={() => setFilters((f) => ({ ...f, q: String((s.query.chip as string[] | undefined)?.[0] ?? "").replace(/^keyword:/, "") }))}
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
              <span className="tnum font-semibold text-foreground">{total}</span> job{total === 1 ? "" : "s"}
              {filters.q && <span> for “{filters.q}”</span>}
            </p>
            {count > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {filters.functions.map((v) => (
                  <FilterChip key={v} label={names[v] ?? v} onRemove={() => toggleArray("functions", v)} />
                ))}
                {filters.industries.map((v) => (
                  <FilterChip key={v} label={names[v] ?? v} onRemove={() => toggleArray("industries", v)} />
                ))}
                {filters.types.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("types", v)} />
                ))}
                {filters.arrangements.map((v) => (
                  <FilterChip key={v} label={v} onRemove={() => toggleArray("arrangements", v)} />
                ))}
                {filters.collections.map((v) => (
                  <FilterChip key={v} label={names[v] ?? v} onRemove={() => toggleArray("collections", v)} />
                ))}
                {(filters.province || filters.district || filters.city) && (
                  <FilterChip
                    label={[filters.city, filters.district, filters.province].map((id) => names[id]).filter(Boolean)[0] ?? "Location"}
                    onRemove={() => setFilters((f) => ({ ...f, city: "", district: "", province: "" }))}
                  />
                )}
              </div>
            )}
          </div>

          {result.error ? (
            <Card>
              <EmptyState icon={Search} title="Could not load jobs" description="The job service did not answer. Please try again." action={<Button variant="outline" size="sm" onClick={() => setFilters({ ...filters })}>Try again</Button>} />
            </Card>
          ) : result.loading && !result.data ? (
            <p className="py-10 text-center text-xs text-muted-foreground">Loading jobs…</p>
          ) : results.length === 0 ? (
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
                />
              ))}
            </div>
          )}
          {total > PAGE_SIZE && (
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span>
                Page {page} of {Math.ceil(total / PAGE_SIZE)}
              </span>
              <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / PAGE_SIZE)} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </div>

        {/* Preview pane */}
        <aside className="scrollbar-thin sticky top-[4.5rem] hidden max-h-[calc(100vh-5.5rem)] overflow-y-auto xl:block">
          {selected ? (
            <JobPreview job={selected} href={detailHref} mode={mode} />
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
        description={`${total} matching vacancies`}
        side="left"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setFilters({ ...emptyFilters, q: filters.q })}>
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setDrawerOpen(false)}>
              Show {total} jobs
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
        description={selected ? `${total} roles in this search` : undefined}
      >
        {selected && <JobPreview job={selected} href={detailHref} mode={mode} embedded />}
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

function nameLookup(reference: Reference | undefined, ...places: Place[][]) {
  const map: Record<string, string> = {};
  for (const r of [...(reference?.industries ?? []), ...(reference?.jobFunctions ?? []), ...(reference?.provinces ?? []), ...places.flat()]) map[r.id] = r.name;
  for (const r of reference?.collections ?? []) map[r.slug ?? r.id] = r.name;
  return map;
}

function JobPreview({ job, href, mode, embedded }: { job: PublicJob; href: string; mode: "public" | "candidate"; embedded?: boolean }) {
  const country = usePlatformStore((s) => s.country);
  const company = job.company;

  return (
    <div className={cn("space-y-3", !embedded && "rounded-xl border border-border bg-card p-4 shadow-soft")}>
      <div className="flex items-start gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ring-1 ring-inset ring-black/10"
          style={{ backgroundColor: company.logoColor }}
        >
          {company.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="truncate text-[12px] font-medium text-foreground/80">{company.name}</p>
            {company.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-accent" />}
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
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5">
        <div>
          <p className="micro-label">Monthly salary</p>
          <p className="tnum mt-0.5 text-[13px] font-semibold">{formatSalary(job, country)}</p>
        </div>
        {job.deadline && (
          <div className="text-right">
            <p className="micro-label">Closing</p>
            <p className="tnum mt-0.5 text-[11px] text-muted-foreground">{formatDate(job.deadline)}</p>
          </div>
        )}
      </div>

      {job.description && <p className="line-clamp-4 text-[11px] leading-relaxed text-muted-foreground">{job.description}</p>}

      {job.requiredSkills.length > 0 && (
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
      )}

      <div className="flex items-center gap-2 pt-1">
        <Link href={href} className={buttonClass("primary", "md", "flex-1")}>
          View full role <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {job.publishedAt && (
        <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Clock className="h-2.5 w-2.5" /> Posted {timeAgo(job.publishedAt)}
        </p>
      )}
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
  reference,
  districts,
  cities,
  count,
  mode,
  onSave,
}: {
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  toggleArray: (key: keyof SearchFilters, value: string) => void;
  reference: Reference | undefined;
  districts: Place[];
  cities: Place[];
  count: number;
  mode: "public" | "candidate";
  onSave: () => void;
}) {
  const country = usePlatformStore((s) => s.country);
  return (
    <div className="space-y-1">
      <FilterGroup title="Job function">
        {(reference?.jobFunctions ?? []).map((f) => (
          <FilterCheck key={f.id} checked={filters.functions.includes(f.id)} onChange={() => toggleArray("functions", f.id)} label={f.name} />
        ))}
      </FilterGroup>
      <FilterGroup title="Industry">
        {(reference?.industries ?? []).map((f) => (
          <FilterCheck key={f.id} checked={filters.industries.includes(f.id)} onChange={() => toggleArray("industries", f.id)} label={f.name} />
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
            {(reference?.provinces ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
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
              <option key={d.id} value={d.id}>
                {d.name}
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
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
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
      <FilterGroup title="Opportunity collections">
        {(reference?.collections ?? []).map((c) => (
          <FilterCheck
            key={c.id}
            checked={filters.collections.includes(c.slug ?? c.id)}
            onChange={() => setFilters((f) => ({ ...f, collections: f.collections.includes(c.slug ?? c.id) ? [] : [c.slug ?? c.id] }))}
            label={c.name}
          />
        ))}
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

/** The collection tiles: names from /reference/collections, counts from GET /jobs?collection=. onSelect gets the slug. */
export function CollectionStrip({ onSelect }: { onSelect?: (slug: string) => void }) {
  const tiles = useLoad(async () => {
    const ref = await loadReference();
    return Promise.all(ref.collections.map(async (c) => ({ ...c, count: (await searchJobs({ collection: c.slug, limit: 1 })).total })));
  }, []).data;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {(tiles ?? []).map((c, i) => {
        const Icon = [Sparkles, Briefcase, MapPin, Wallet][i] ?? Briefcase;
        return (
          <button
            key={c.id}
            onClick={() => onSelect?.(c.slug ?? c.id)}
            className="group rounded-xl border border-border bg-card p-3 text-left transition hover:border-muted-foreground/30 hover:shadow-soft"
          >
            <Icon className="h-4 w-4 text-accent" />
            <p className="mt-2 text-[12px] font-semibold">{c.name}</p>
            <p className="tnum text-[10px] text-muted-foreground">
              {c.count} live role{c.count === 1 ? "" : "s"}
            </p>
          </button>
        );
      })}
    </div>
  );
}
