"use client";

import * as React from "react";
import {
  AlertCircle,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Filter,
  Info,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate, Company } from "@/types";
import { evaluateQuery, parseQuery } from "@/lib/booleanSearch";
import { formatDate, money } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  EmptyState,
  Field,
  Input,
  Modal,
  Progress,
  Select,
  Textarea,
  useToast,
} from "@/components/shared/ui";

const EXAMPLE = '(procurement OR purchasing) AND ("global sourcing" OR "international procurement")';

export function CandidateSearch({ company }: { company: Company }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [query, setQuery] = React.useState(EXAMPLE);
  const [district, setDistrict] = React.useState("");
  const [minYears, setMinYears] = React.useState(0);
  const [onlyCollections, setOnlyCollections] = React.useState(false);
  const [previewId, setPreviewId] = React.useState<string | null>(null);
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [searchName, setSearchName] = React.useState("");
  const [filterDrawer, setFilterDrawer] = React.useState(false);

  const parsed = React.useMemo(() => parseQuery(query), [query]);
  const candidates = store.candidates.filter((c) => c.visibility === "Searchable");
  const results = candidates.filter((candidate) => {
    if (district && candidate.district !== district) return false;
    if (minYears && candidate.yearsExperience < minYears) return false;
    if (onlyCollections && candidate.collectionFlags.length === 0) return false;
    if (!parsed.ast) return true;
    const haystack = [
      candidate.name,
      candidate.headline,
      candidate.summary,
      candidate.city,
      candidate.district,
      ...candidate.skills,
      ...candidate.experience.map((e) => `${e.title} ${e.company} ${e.description}`),
      ...candidate.education.map((e) => `${e.qualification} ${e.institution}`),
      ...candidate.collectionFlags,
    ].join(" ");
    return evaluateQuery(parsed.ast, haystack);
  });

  const preview = store.candidates.find((c) => c.id === previewId);
  const savedSearches = company.savedSearches ?? [];

  const downloadCv = (candidate: Candidate) => {
    const result = store.downloadSearchCv(company.id, candidate.id);
    toast(result.message, result.ok ? "success" : "error");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">Candidate search</h1>
          <p className="mt-1 max-w-[64ch] text-[12px] leading-relaxed text-muted-foreground">
            Explicit Boolean logic with quoted phrases. Private profiles stay excluded; contact access follows your package.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={company.credits.cvDownloads > 0 ? "success" : "destructive"} dot>
            <span className="tnum">{company.credits.cvDownloads}</span> CV downloads left
          </Badge>
          <span className="text-[10px] text-muted-foreground">Expires {formatDate(company.credits.expiresAt)}</span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          <Card className="p-3">
            <Field
              label="Boolean query"
              hint="Use AND, OR, NOT, parentheses and quoted phrases. Spaces between terms are treated as AND."
            >
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={2}
                placeholder={EXAMPLE}
                className="font-mono text-xs"
              />
            </Field>
            <div className="mt-2 overflow-x-auto rounded-md border border-border bg-muted/30 px-2.5 py-2 font-mono text-[11px] leading-relaxed">
              <span className="mr-2 select-none text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/60">Parsed</span>
              {query.split(/(\bAND\b|\bOR\b|\bNOT\b|\(|\)|"[^"]*")/g).map((part, i) =>
                !part ? null : /^(AND|OR|NOT)$/.test(part) ? (
                  <span key={i} className="rounded bg-foreground px-1 py-0.5 text-[10px] font-semibold text-background">
                    {part}
                  </span>
                ) : /^[\(\)]$/.test(part) ? (
                  <span key={i} className="font-semibold text-muted-foreground">
                    {part}
                  </span>
                ) : part.startsWith('"') ? (
                  <span key={i} className="text-accent">
                    {part}
                  </span>
                ) : (
                  <span key={i} className="text-foreground/80">
                    {part}
                  </span>
                ),
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setQuery(EXAMPLE)}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
              >
                Use procurement example
              </button>
              <button
                onClick={() => setQuery('("React" OR "Next.js") AND TypeScript')}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
              >
                React example
              </button>
              <button
                onClick={() => setQuery('"Automotive Diagnostics" AND NOT "Workshop Manager"')}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary"
              >
                Automotive example
              </button>
              <Button variant="ghost" size="sm" className="ml-auto lg:hidden" onClick={() => setFilterDrawer(true)}>
                <Filter className="h-3 w-3" /> Filters
              </Button>
            </div>
            <div className="mt-2 rounded-md border border-border bg-muted/30 p-2">
              <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3 text-primary" /> How Career141 understood this search
              </p>
              <div className="flex flex-wrap items-center gap-1">
                {parsed.chips.map((chip, index) => (
                  <span
                    key={`${chip.label}-${index}`}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      chip.kind === "term"
                        ? "border border-primary/25 bg-primary-soft text-primary"
                        : "bg-slate-700 text-white"
                    }`}
                  >
                    {chip.kind === "term" ? `“${chip.label}”` : chip.kind === "paren" ? chip.label : chip.label}
                  </span>
                ))}
                {parsed.chips.length === 0 && <span className="text-[11px] text-muted-foreground">No terms yet.</span>}
              </div>
              {parsed.error ? (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-destructive">
                  <AlertCircle className="h-2.5 w-2.5" /> {parsed.error}
                </p>
              ) : (
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {parsed.ast
                    ? `${parsed.terms.length} terms parsed with explicit operator precedence. Matching profile text across skills, roles, education and collections.`
                    : "Showing all searchable profiles."}
                </p>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => toast(`${results.length} searchable profiles match this query.`, "info")}>
                <Search className="h-3 w-3" /> Run search
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSaveOpen(true)}>
                <Bookmark className="h-3 w-3" /> Save search
              </Button>
              <span className="text-[11px] text-muted-foreground">{results.length} results</span>
            </div>
            {savedSearches.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-border/60 pt-2">
                <span className="text-[11px] text-muted-foreground">Saved:</span>
                {savedSearches.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setQuery(s.query)}
                    className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] hover:border-primary/40"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
              <Info className="h-2.5 w-2.5" /> A query never reveals private profiles. Saved searches keep operator logic intact.
            </p>
          </Card>

          <div className="grid gap-2.5">
            {results.map((candidate) => (
              <Card key={candidate.id} className="p-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">
                    {candidate.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-semibold">{candidate.name}</p>
                      <Badge tone="muted">{candidate.yearsExperience} yrs</Badge>
                      <Badge tone="muted">{candidate.district}</Badge>
                      <Badge tone={candidate.availability === "Immediate" ? "success" : "muted"}>{candidate.availability}</Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{candidate.headline}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {candidate.skills.slice(0, 6).map((s) => (
                        <Badge key={s} tone="muted">{s}</Badge>
                      ))}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{candidate.summary}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => setPreviewId(candidate.id)}>
                      <Eye className="h-3 w-3" /> Preview
                    </Button>
                    <Button size="sm" onClick={() => downloadCv(candidate)}>
                      <Download className="h-3 w-3" /> Unlock CV
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
            {results.length === 0 && (
              <Card>
                <EmptyState
                  icon={Search}
                  title="No searchable profiles match"
                  description="Check operator logic, remove a filter or use broader synonyms. Missing information is shown rather than guessed."
                />
              </Card>
            )}
          </div>
        </div>

        <aside className="space-y-3">
          <Card className="p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
              <SlidersHorizontal className="h-3 w-3" /> Refine
            </p>
            <div className="space-y-2.5">
              <Field label="District">
                <Select value={district} onChange={(e) => setDistrict(e.target.value)}>
                  <option value="">Any district</option>
                  {[...new Set(candidates.map((c) => c.district))].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Minimum experience">
                <Input type="number" min={0} value={minYears} onChange={(e) => setMinYears(Number(e.target.value))} />
              </Field>
              <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={onlyCollections}
                  onChange={(e) => setOnlyCollections(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                />
                Collection members only
              </label>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDistrict("");
                  setMinYears(0);
                  setOnlyCollections(false);
                  setQuery("");
                }}
              >
                Reset
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Plan allowance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="tnum text-[20px] font-semibold tracking-[-0.02em]">
                    {company.credits.cvDownloads}
                    <span className="ml-1 text-[11px] font-normal text-muted-foreground">of 25 CV unlocks</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground">remaining</span>
                </div>
                <Progress value={Math.min(100, (company.credits.cvDownloads / 25) * 100)} className="mt-2" />
                <p className="mt-1.5 text-[10px] text-muted-foreground">Expires {formatDate(company.credits.expiresAt)}</p>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="text-muted-foreground">Job credits</span>
                <span className="tnum font-semibold">{company.credits.jobPosts}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Package spend</span>
                <span className="font-semibold">
                  {money(store.invoices.filter((i) => i.companyId === company.id && i.status === "Paid").reduce((s, i) => s + i.total, 0), store.country)}
                </span>
              </div>
              <p className="mt-1 rounded bg-muted/50 p-2 text-[11px] leading-relaxed text-muted-foreground">
                Every download consumes one credit and notifies the candidate once. Previewing a profile does not consume credits.
              </p>
              <a href="/employer/billing" className="text-[11px] font-medium text-primary hover:underline">
                Buy more credits →
              </a>
            </CardContent>
          </Card>

          <Card className="bg-muted/30">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                <FileText className="h-3 w-3" /> Internal database rules
              </p>
              Career141-sourced profiles stay separate from general employer access. Searchability is a candidate choice, and contact
              details require the appropriate permission and allowance.
            </CardContent>
          </Card>
        </aside>
      </div>

      <Drawer open={filterDrawer} onClose={() => setFilterDrawer(false)} title="Refine search" side="left">
        <div className="space-y-3">
          <Field label="District">
            <Select value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="">Any district</option>
              {[...new Set(candidates.map((c) => c.district))].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <Field label="Minimum experience">
            <Input type="number" min={0} value={minYears} onChange={(e) => setMinYears(Number(e.target.value))} />
          </Field>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={onlyCollections} onChange={(e) => setOnlyCollections(e.target.checked)} />
            Collection members only
          </label>
        </div>
      </Drawer>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreviewId(null)}
        title={preview ? `${preview.name} — profile preview` : "Profile preview"}
        description={preview?.headline}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreviewId(null)}>
              Close
            </Button>
            {preview && (
              <Button onClick={() => downloadCv(preview)}>
                <Download className="h-3.5 w-3.5" /> Download CV ({company.credits.cvDownloads} left)
              </Button>
            )}
          </>
        }
      >
        {preview && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="muted">{preview.yearsExperience} years</Badge>
              <Badge tone="muted">{preview.city}</Badge>
              <Badge tone="muted">{preview.workPreference}</Badge>
              <Badge tone={preview.availability === "Immediate" ? "success" : "muted"}>{preview.availability}</Badge>
              {preview.collectionFlags.map((c) => (
                <Badge key={c} tone="primary">{c}</Badge>
              ))}
            </div>
            <p className="leading-relaxed text-muted-foreground">{preview.summary}</p>
            <div>
              <p className="mb-1 font-semibold">Skills</p>
              <div className="flex flex-wrap gap-1">
                {preview.skills.map((s) => (
                  <Badge key={s} tone="muted">{s}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 font-semibold">Experience</p>
              <div className="space-y-1.5">
                {preview.experience.map((exp) => (
                  <div key={exp.id} className="border-l-2 border-primary/30 pl-2">
                    <p className="font-medium">{exp.title} · {exp.company}</p>
                    <p className="text-[11px] text-muted-foreground">{exp.period}</p>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">{exp.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 font-semibold">Education</p>
              {preview.education.map((e) => (
                <p key={e.id} className="text-[11px] text-muted-foreground">{e.qualification} · {e.institution} · {e.year}</p>
              ))}
            </div>
            <Alert tone="info" title="Contact details">
              Email and phone unlocks are controlled by your package. Downloading the CV consumes one allowance and notifies the
              candidate.
            </Alert>
          </div>
        )}
      </Modal>

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save this Boolean search"
        description="Keep the explicit operator logic so you can rerun it later."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!searchName.trim()) {
                  toast("Name your search first.", "error");
                  return;
                }
                if (parsed.error) {
                  toast("Fix the query syntax before saving.", "error");
                  return;
                }
                store.saveEmployerSearch(company.id, searchName.trim(), query);
                setSearchName("");
                setSaveOpen(false);
                toast("Boolean search saved.", "success");
              }}
            >
              Save search
            </Button>
          </>
        }
      >
        <Field label="Search name" required>
          <Input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="e.g. International procurement" />
        </Field>
        <p className="mt-2 rounded bg-muted/40 p-2 font-mono text-[11px] text-muted-foreground">{query}</p>
      </Modal>
    </div>
  );
}
