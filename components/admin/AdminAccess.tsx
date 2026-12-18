"use client";

import * as React from "react";
import { KeyRound, Plus, ShieldCheck, UserPlus } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { DeviceSessions } from "@/components/shared/DeviceSessions";
import type { AdminRole } from "@/types";
import { uid } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Modal,
  Select,
  useToast,
} from "@/components/shared/ui";

const PERMISSIONS: { key: keyof AdminRole["permissions"]; label: string }[] = [
  { key: "verifyCompanies", label: "Verify companies" },
  { key: "moderateJobs", label: "Moderate jobs" },
  { key: "candidateData", label: "Candidate data" },
  { key: "finance", label: "Finance" },
  { key: "packages", label: "Packages" },
  { key: "support", label: "Support" },
  { key: "accessControl", label: "Access control" },
];

export function AdminAccess() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<AdminRole>({
    id: "",
    name: "",
    email: "",
    role: "Support",
    permissions: {
      verifyCompanies: false,
      moderateJobs: false,
      candidateData: false,
      finance: false,
      packages: false,
      support: true,
      accessControl: false,
    },
  });

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Access control</h1>
          <p className="text-xs text-muted-foreground">
            Role-based admin permissions. Support cannot browse all CVs or conversations by default, and finance cannot moderate jobs.
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <UserPlus className="h-3.5 w-3.5" /> Add staff account
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Staff accounts
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Staff member</th>
                <th className="px-3 py-2 font-medium">Role</th>
                {PERMISSIONS.map((p) => (
                  <th key={p.key} className="px-2 py-2 text-center font-medium">{p.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {store.adminRoles.map((admin) => (
                <tr key={admin.id} className="hover:bg-muted/20">
                  <td className="px-3 py-2">
                    <p className="font-medium">{admin.name}</p>
                    <p className="text-[11px] text-muted-foreground">{admin.email}</p>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={admin.role === "Super Admin" ? "primary" : admin.role === "Finance" ? "success" : "muted"}>
                      {admin.role}
                    </Badge>
                  </td>
                  {PERMISSIONS.map((p) => (
                    <td key={p.key} className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={admin.permissions[p.key]}
                        onChange={(e) => {
                          store.updateAdminRole(admin.id, { permissions: { ...admin.permissions, [p.key]: e.target.checked } });
                          toast(`${p.label} ${e.target.checked ? "granted to" : "revoked from"} ${admin.name}`, "info");
                        }}
                        className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                        aria-label={`${p.label} for ${admin.name}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
          Permission changes are visible immediately and recorded in the audit log on sensitive actions.
        </div>
      </Card>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5" /> Sensitive actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs text-muted-foreground">
            {[
              "Refunds require the Finance permission and always create an audit entry.",
              "Removing a live job requires Moderation permission and sends an explanation to the employer.",
              "Changing package prices requires Packages permission; past invoices remain unchanged.",
              "Candidate identity changes require Candidate data permission and preserve change history.",
            ].map((line) => (
              <p key={line} className="flex items-start gap-1.5">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-success" /> {line}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Boundaries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs text-muted-foreground">
            <p>Admins do not post jobs on behalf of employers without a support ticket and employer consent.</p>
            <p>Support staff cannot browse all CVs or conversations by default; access is granted per role.</p>
            <p>No public admin signup. Recovery goes through an authorised administrator.</p>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a staff account"
        description="Assign a role and explicit permissions. No public signup is involved."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!draft.name.trim() || !draft.email.trim()) {
                  toast("Name and staff email are required.", "error");
                  return;
                }
                const result = store.addAdminRole({ ...draft, id: uid("adm") });
                toast(result.message, result.ok ? "success" : "error");
                if (result.ok) {
                  setAddOpen(false);
                  setDraft({ ...draft, name: "", email: "" });
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Create account
            </Button>
          </>
        }
      >
        <div className="space-y-2.5">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <Field label="Staff email" required>
              <Input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="name@career141.lk" />
            </Field>
          </div>
          <Field label="Role" required>
            <Select
              value={draft.role}
              onChange={(e) => {
                const role = e.target.value as AdminRole["role"];
                setDraft({
                  ...draft,
                  role,
                  permissions: {
                    verifyCompanies: role === "Super Admin" || role === "Moderation",
                    moderateJobs: role === "Super Admin" || role === "Moderation",
                    candidateData: role === "Super Admin" || role === "Moderation",
                    finance: role === "Super Admin" || role === "Finance",
                    packages: role === "Super Admin" || role === "Finance",
                    support: role === "Super Admin" || role === "Support",
                    accessControl: role === "Super Admin",
                  },
                });
              }}
            >
              {["Super Admin", "Finance", "Moderation", "Support"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <div className="rounded-md border border-border p-2.5">
            <p className="mb-1 text-[11px] font-semibold">Permissions</p>
            {PERMISSIONS.map((p) => (
              <label key={p.key} className="flex items-center justify-between border-b border-border/60 py-1 text-[11px] last:border-0">
                {p.label}
                <input
                  type="checkbox"
                  checked={draft.permissions[p.key]}
                  onChange={(e) => setDraft({ ...draft, permissions: { ...draft.permissions, [p.key]: e.target.checked } })}
                  className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                />
              </label>
            ))}
          </div>
          <Alert tone="warning">Two-step verification is always required for admin sign-in, including new accounts.</Alert>
        </div>
      </Modal>
      <DeviceSessions />
    </div>
  );
}
