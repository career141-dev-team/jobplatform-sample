"use client";

import * as React from "react";
import { Check, Package, Plus, Save } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Package as Pkg } from "@/types";
import { money, uid } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Modal,
  Textarea,
  Toggle,
  useToast,
} from "@/components/shared/ui";

export function AdminPackages() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [drafts, setDrafts] = React.useState<Record<string, Pkg>>({});
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newPkg, setNewPkg] = React.useState<Pkg>({
    id: "",
    name: "",
    price: 15000,
    jobCredits: 1,
    cvDownloads: 25,
    validityDays: 30,
    featured: false,
    active: true,
    description: "",
  });

  const value = (pkg: Pkg): Pkg => drafts[pkg.id] ?? pkg;
  const update = (pkg: Pkg, patch: Partial<Pkg>) =>
    setDrafts((d) => ({ ...d, [pkg.id]: { ...value(pkg), ...patch } }));

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Packages</h1>
          <p className="text-xs text-muted-foreground">
            Configure prices, job credits, CV download allowances and validity. New prices apply to new purchases only.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> New package
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {store.packages.map((pkg) => {
          const draft = value(pkg);
          return (
            <Card key={pkg.id} className="flex flex-col">
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5 text-primary" /> {pkg.name}
                </CardTitle>
                {pkg.featured && <Badge tone="primary">Popular</Badge>}
              </CardHeader>
              <CardContent className="flex-1 space-y-2">
                <Field label="Price (LKR)" required>
                  <Input type="number" value={draft.price} onChange={(e) => update(pkg, { price: Number(e.target.value) })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Job credits">
                    <Input type="number" value={draft.jobCredits} onChange={(e) => update(pkg, { jobCredits: Number(e.target.value) })} />
                  </Field>
                  <Field label="CV downloads">
                    <Input type="number" value={draft.cvDownloads} onChange={(e) => update(pkg, { cvDownloads: Number(e.target.value) })} />
                  </Field>
                </div>
                <Field label="Validity (days)">
                  <Input type="number" value={draft.validityDays} onChange={(e) => update(pkg, { validityDays: Number(e.target.value) })} />
                </Field>
                <Field label="Description">
                  <Textarea rows={2} value={draft.description} onChange={(e) => update(pkg, { description: e.target.value })} />
                </Field>
                <Toggle checked={draft.active} onChange={(v) => update(pkg, { active: v })} label="Available for purchase" />
                <Toggle checked={draft.featured} onChange={(v) => update(pkg, { featured: v })} label="Featured badge" />
                <p className="rounded bg-muted/40 p-2 text-[11px] text-muted-foreground">
                  Candidates see {money(draft.price, store.country)} in {store.country === "LK" ? "LKR" : "the selected display currency"}.
                </p>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    const result = store.savePackage(draft);
                    toast(result.message, result.ok ? "success" : "error");
                    setDrafts((d) => {
                      const next = { ...d };
                      delete next[pkg.id];
                      return next;
                    });
                  }}
                >
                  <Save className="h-3 w-3" /> Save package
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-3">
        <CardHeader>
          <CardTitle>Charging rules</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          <p className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> Package price includes 18% VAT; invoices show subtotal and tax.</p>
          <p className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> Publishing consumes one job credit; unused credits remain until expiry.</p>
          <p className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> CV downloads decrement the allowance and notify the candidate once.</p>
          <p className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> Consolidated campaign roles are charged individually unless overridden at launch.</p>
        </CardContent>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a package"
        description="New packages appear immediately in employer checkout."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!newPkg.name.trim()) {
                  toast("Package name is required.", "error");
                  return;
                }
                const pkg = { ...newPkg, id: `pkg-${uid("p")}` };
                const result = store.savePackage(pkg);
                toast(result.message, result.ok ? "success" : "error");
                setCreateOpen(false);
                setNewPkg({ ...newPkg, name: "", description: "" });
              }}
            >
              Create package
            </Button>
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Name" required className="sm:col-span-2">
            <Input value={newPkg.name} onChange={(e) => setNewPkg({ ...newPkg, name: e.target.value })} placeholder="e.g. Seasonal" />
          </Field>
          <Field label="Price (LKR)" required>
            <Input type="number" value={newPkg.price} onChange={(e) => setNewPkg({ ...newPkg, price: Number(e.target.value) })} />
          </Field>
          <Field label="Validity (days)" required>
            <Input type="number" value={newPkg.validityDays} onChange={(e) => setNewPkg({ ...newPkg, validityDays: Number(e.target.value) })} />
          </Field>
          <Field label="Job credits" required>
            <Input type="number" value={newPkg.jobCredits} onChange={(e) => setNewPkg({ ...newPkg, jobCredits: Number(e.target.value) })} />
          </Field>
          <Field label="CV downloads" required>
            <Input type="number" value={newPkg.cvDownloads} onChange={(e) => setNewPkg({ ...newPkg, cvDownloads: Number(e.target.value) })} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea rows={2} value={newPkg.description} onChange={(e) => setNewPkg({ ...newPkg, description: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
