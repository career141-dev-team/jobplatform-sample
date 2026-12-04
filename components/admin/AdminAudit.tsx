"use client";

import * as React from "react";
import { Download, Search, ShieldCheck } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { downloadTextFile, formatDateTime } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  useToast,
} from "@/components/shared/ui";

export function AdminAudit() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState("all");
  const entries = store.audit.filter((entry) => {
    if (role !== "all" && entry.role !== role) return false;
    if (search) {
      const haystack = `${entry.actor} ${entry.action} ${entry.target} ${entry.detail}`.toLowerCase();
      if (!haystack.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Audit log</h1>
          <p className="text-xs text-muted-foreground">
            Timestamped record of changes to jobs, profiles, accounts, payments, packages and permissions.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const rows = [
              ["Timestamp", "Actor", "Role", "Action", "Target", "Detail"],
              ...entries.map((e) => [e.at, e.actor, e.role, e.action, e.target, e.detail.replace(/,/g, ";")]),
            ];
            downloadTextFile("career141-audit.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv");
            toast("Audit CSV downloaded", "success");
          }}
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> {entries.length} entries
          </CardTitle>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search audit" className="h-8 w-[200px] pl-8 text-xs" />
            </div>
            <Select value={role} onChange={(e) => setRole(e.target.value)} className="h-8 w-[130px] text-xs" aria-label="Filter role">
              <option value="all">All roles</option>
              <option value="admin">Admin</option>
              <option value="employer">Employer</option>
              <option value="candidate">Candidate</option>
              <option value="system">System</option>
            </Select>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Timestamp</th>
                <th className="px-3 py-2 font-medium">Actor</th>
                <th className="px-3 py-2 font-medium">Action</th>
                <th className="px-3 py-2 font-medium">Target</th>
                <th className="px-3 py-2 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((entry) => (
                <tr key={entry.id} className="align-top hover:bg-muted/20">
                  <td className="whitespace-nowrap px-3 py-2 text-[11px] text-muted-foreground">{formatDateTime(entry.at)}</td>
                  <td className="px-3 py-2">
                    <p className="font-medium">{entry.actor}</p>
                    <Badge tone={entry.role === "admin" ? "warning" : entry.role === "employer" ? "info" : "muted"}>{entry.role}</Badge>
                  </td>
                  <td className="px-3 py-2 font-medium">{entry.action}</td>
                  <td className="px-3 py-2 text-muted-foreground">{entry.target}</td>
                  <td className="px-3 py-2 text-[11px] text-muted-foreground">{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {entries.length === 0 && <EmptyState icon={ShieldCheck} title="No audit entries match" />}
      </Card>
    </div>
  );
}
