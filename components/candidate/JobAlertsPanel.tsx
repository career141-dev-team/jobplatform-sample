"use client";

// Job alerts on the real backend (DEMO-06): saved searches (create, delete), the alerts sent to me, and notification settings.
import * as React from "react";
import { Bell, Plus, Trash2 } from "lucide-react";
import { toJob, type RawJob } from "@/lib/public";
import { createSavedSearch, deleteSavedSearch, errorText, listJobAlerts, listSavedSearches, useCall } from "@/lib/candidate";
import { NotificationPrefs } from "@/components/candidate/CandidateSettings";
import { JobCard } from "@/components/shared/JobBits";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, useToast } from "@/components/shared/ui";

const TYPES: [string, string][] = [
  ["FULL_TIME", "Full-time"],
  ["PART_TIME", "Part-time"],
  ["CONTRACT", "Contract"],
  ["INTERNSHIP", "Internship"],
];
const PLACES: [string, string][] = [
  ["ONSITE", "Onsite"],
  ["HYBRID", "Hybrid"],
  ["REMOTE", "Remote"],
];

const describe = (q: Record<string, unknown>) =>
  [...((q.chip as string[] | undefined) ?? []).map((c) => c.replace(/^!?\w+:/, "")), ...((q.employmentType as string[] | undefined) ?? []), ...((q.workplaceType as string[] | undefined) ?? [])]
    .map((s) => s.replace(/_/g, " ").toLowerCase())
    .join(" · ") || "All jobs";

export function JobAlertsPanel() {
  const { toast } = useToast();
  const searches = useCall(listSavedSearches);
  const sent = useCall(listJobAlerts);
  const [name, setName] = React.useState("");
  const [keywords, setKeywords] = React.useState("");
  const [types, setTypes] = React.useState<string[]>([]);
  const [places, setPlaces] = React.useState<string[]>([]);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const flip = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const chip = keywords.split(",").map((k) => k.trim()).filter(Boolean).map((k) => `keyword:${k}`);
      await createSavedSearch(name.trim(), {
        ...(chip.length ? { chip } : {}),
        ...(types.length ? { employmentType: types } : {}),
        ...(places.length ? { workplaceType: places } : {}),
      });
      setName("");
      setKeywords("");
      setTypes([]);
      setPlaces([]);
      toast("Job alert created.", "success");
      await searches.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const list = searches.data?.items ?? [];
  const alerts = sent.data?.items ?? [];
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>My job alerts</CardTitle>
            <p className="text-xs text-muted-foreground">We tell you when a new job fits one of these searches (up to 20).</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {searches.error && <Alert tone="warning">Could not load your alerts. {searches.error}</Alert>}
            {list.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{s.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{describe(s.query)}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete alert ${s.name}`}
                  onClick={async () => {
                    try {
                      await deleteSavedSearch(s.id);
                      toast("Job alert deleted.", "info");
                      await searches.reload();
                    } catch (e) {
                      setError(errorText(e));
                    }
                  }}
                >
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
            {!searches.loading && list.length === 0 && <p className="text-xs text-muted-foreground">No job alerts yet. Create one below.</p>}

            <div className="space-y-2 rounded-md border border-dashed border-border p-3">
              {error && <Alert tone="destructive">{error}</Alert>}
              <Field label="Alert name" required>
                <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Accountant jobs in Colombo" />
              </Field>
              <Field label="Keywords" optional hint="Comma separated, for example accountant, SAP">
                <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-1.5">
                {[...TYPES.map(([v, l]) => ["t", v, l] as const), ...PLACES.map(([v, l]) => ["p", v, l] as const)].map(([k, v, l]) => {
                  const on = (k === "t" ? types : places).includes(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => (k === "t" ? flip(types, setTypes, v) : flip(places, setPlaces, v))}
                      className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-primary bg-primary-soft text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>
              <Button size="sm" disabled={busy || !name.trim()} onClick={create}>
                <Plus className="h-3.5 w-3.5" /> Create alert
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5" /> Jobs we alerted you to
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {sent.error && <Alert tone="warning">Could not load your alerts. {sent.error}</Alert>}
            {alerts.map((a) => (
              <JobCard key={a.id} job={toJob(a.job as RawJob)} compact />
            ))}
            {!sent.loading && !sent.error && alerts.length === 0 && (
              <EmptyState icon={Bell} title="No alerts yet" description="New jobs that fit your alerts and profile show up here." />
            )}
          </CardContent>
        </Card>
      </div>
      <NotificationPrefs />
    </div>
  );
}
