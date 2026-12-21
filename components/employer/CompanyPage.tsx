"use client";

import * as React from "react";
import { BadgeCheck } from "lucide-react";
import { errorText } from "@/lib/candidate";
import { getCompany, updateCompany } from "@/lib/employer";
import { useLoad, useReference } from "@/lib/public";
import { Alert, Badge, Button, Card, Field, Input, Select, Textarea, useToast } from "@/components/shared/ui";

const SIZES: [string, string][] = [
  ["SIZE_1_10", "1 to 10 people"],
  ["SIZE_11_50", "11 to 50"],
  ["SIZE_51_200", "51 to 200"],
  ["SIZE_201_500", "201 to 500"],
  ["SIZE_501_1000", "501 to 1000"],
  ["SIZE_1001_PLUS", "More than 1000"],
];

/** View and edit the company profile (GET and PATCH /companies/{id}). Logo and banner are not built yet. */
export function CompanyPage({ companyId }: { companyId: string }) {
  const { toast } = useToast();
  const ref = useReference();
  const c = useLoad(() => getCompany(companyId), [companyId]);
  const [f, setF] = React.useState({ name: "", about: "", website: "", industryId: "", size: "" });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    const x = c.data;
    if (x) setF({ name: x.name, about: x.about ?? "", website: x.website ?? "", industryId: x.industry?.id ?? "", size: x.size ?? "" });
  }, [c.data]);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await updateCompany(companyId, {
        name: f.name.trim(),
        about: f.about.trim() || null,
        website: f.website.trim() || null,
        industryId: f.industryId || null,
        size: f.size || null,
      });
      toast("Company saved", "success");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <div className="mb-3 flex items-center gap-2">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Company</h1>
        {c.data && (c.data.verified ? <Badge tone="success"><BadgeCheck className="mr-1 inline h-3 w-3" />Verified</Badge> : <Badge tone="muted">Not verified yet</Badge>)}
      </div>
      {c.error && <Alert tone="destructive">{c.error}</Alert>}
      {c.data && (
        <Card className="space-y-3 p-4">
          {error && <Alert tone="destructive">{error}</Alert>}
          <Field label="Company name" required>
            <Input value={f.name} maxLength={160} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="About">
            <Textarea rows={5} value={f.about} onChange={(e) => set("about", e.target.value)} />
          </Field>
          <Field label="Website">
            <Input value={f.website} placeholder="https://" onChange={(e) => set("website", e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Industry">
              <Select value={f.industryId} onChange={(e) => set("industryId", e.target.value)}>
                <option value="">Choose…</option>
                {(ref?.industries ?? []).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Company size">
              <Select value={f.size} onChange={(e) => set("size", e.target.value)}>
                <option value="">Choose…</option>
                {SIZES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="text-[11px] text-muted-foreground">Only company admins, or members allowed to manage the company, can save. The verified badge comes from a Career141 check.</p>
          <div className="flex justify-end">
            <Button disabled={busy || f.name.trim().length < 2} onClick={save}>
              {busy ? "Saving…" : "Save company"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
