"use client";

import Link from "next/link";
import * as React from "react";
import { AlertCircle, CreditCard, Download, RefreshCw, RotateCcw, Wallet } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Invoice } from "@/types";
import { downloadTextFile, formatDate, formatDateTime, money } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Modal,
  Select,
  Stat,
  Tabs,
  Textarea,
  useToast,
} from "@/components/shared/ui";

export function AdminPayments() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [action, setAction] = React.useState<"refund" | "reconcile">("reconcile");
  const [note, setNote] = React.useState("");

  const invoices = store.invoices
    .filter((i) => (tab === "failed" ? i.status === "Failed" : true))
    .filter((i) => (statusFilter === "all" ? true : i.status === statusFilter))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const selected = store.invoices.find((i) => i.id === selectedId);
  const paid = store.invoices.filter((i) => i.status === "Paid");
  const failed = store.invoices.filter((i) => i.status === "Failed");
  const refunded = store.invoices.filter((i) => i.status === "Refunded");

  const invoiceText = (invoice: Invoice) => {
    const company = store.companies.find((c) => c.id === invoice.companyId);
    const job = store.jobs.find((j) => j.id === invoice.jobId);
    return `CAREER141 — INVOICE ${invoice.number}
Status: ${invoice.status}
Company: ${company?.name ?? invoice.companyId}
Item: ${job?.title ?? "Credit purchase"}
Subtotal: LKR ${invoice.subtotal.toLocaleString()}
VAT: LKR ${invoice.tax.toLocaleString()}
Total: LKR ${invoice.total.toLocaleString()}
Method: ${invoice.method}
Created: ${formatDateTime(invoice.createdAt)}
${invoice.failureReason ? `Failure: ${invoice.failureReason}` : ""}`;
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Payments & reconciliation</h1>
        <p className="text-xs text-muted-foreground">
          Reconcile failed payments, allocate package credits, inspect invoices and issue authorised refunds.
        </p>
      </div>

      <div className="mb-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Paid volume" value={money(paid.reduce((s, i) => s + i.total, 0), store.country)} icon={Wallet} tone="success" note={`${paid.length} paid invoices`} />
        <Stat label="Failed payments" value={failed.length} icon={AlertCircle} tone="danger" note="Jobs kept as drafts" onClick={() => { setTab("failed"); setStatusFilter("all"); }} />
        <Stat label="Refunds issued" value={refunded.length} icon={RotateCcw} note={money(refunded.reduce((s, i) => s + i.total, 0), store.country)} />
        <Stat label="Pending checkouts" value={store.invoices.filter((i) => i.status === "Pending").length} icon={CreditCard} tone="warning" note="Awaiting employer payment" />
      </div>

      <Tabs
        tabs={[
          { id: "all", label: "All transactions", count: store.invoices.length },
          { id: "failed", label: "Failed payments", count: failed.length },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-2"
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Transactions</CardTitle>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-[160px]" aria-label="Filter status">
            <option value="all">All statuses</option>
            <option>Paid</option>
            <option>Failed</option>
            <option>Pending</option>
            <option>Refunded</option>
          </Select>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Invoice</th>
                <th className="px-3 py-2 font-medium">Company</th>
                <th className="px-3 py-2 font-medium">Item</th>
                <th className="px-3 py-2 font-medium">Created</th>
                <th className="px-3 py-2 font-medium">Method</th>
                <th className="px-3 py-2 font-medium">Total</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoices.map((invoice) => {
                const company = store.companies.find((c) => c.id === invoice.companyId);
                const job = store.jobs.find((j) => j.id === invoice.jobId);
                return (
                  <tr key={invoice.id} className="hover:bg-muted/20">
                    <td className="px-3 py-2 font-medium">{invoice.number}</td>
                    <td className="px-3 py-2">{company?.name}</td>
                    <td className="px-3 py-2">
                      {job ? job.title : "Credit purchase"}
                      {job && <span className="block text-[11px] text-muted-foreground">Publication: {job.publicationState} · Payment: {job.paymentState}</span>}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{formatDate(invoice.createdAt)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{invoice.method}</td>
                    <td className="px-3 py-2">{money(invoice.total, store.country)}</td>
                    <td className="px-3 py-2">
                      <Badge tone={invoice.status === "Paid" ? "success" : invoice.status === "Failed" ? "destructive" : invoice.status === "Refunded" ? "info" : "warning"}>
                        {invoice.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" onClick={() => setSelectedId(invoice.id)}>
                          Inspect
                        </Button>
                        {invoice.status === "Failed" && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedId(invoice.id);
                              setAction("reconcile");
                              setNote("Verified with the payment provider. Package credits allocated and the job published without re-charging.");
                            }}
                          >
                            <RefreshCw className="h-3 w-3" /> Resolve
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {invoices.length === 0 && <EmptyState icon={Wallet} title="No transactions in this filter" />}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `Invoice ${selected.number}` : "Invoice"}
        description={selected ? `${store.companies.find((c) => c.id === selected.companyId)?.name} · ${formatDateTime(selected.createdAt)}` : ""}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedId(null)}>Close</Button>
            {selected && (
              <Button
                variant="outline"
                onClick={() => {
                  downloadTextFile(`${selected.number}.txt`, invoiceText(selected));
                  toast("Invoice downloaded", "success");
                }}
              >
                <Download className="h-3 w-3" /> Download
              </Button>
            )}
            {selected && selected.status !== "Refunded" && (
              <Button
                onClick={() => {
                  if (!note.trim()) {
                    toast("Add a reconciliation note first.", "error");
                    return;
                  }
                  const result = store.resolveInvoice(selected.id, action);
                  toast(result.message, result.ok ? "success" : "error");
                  setSelectedId(null);
                }}
              >
                {action === "refund" ? "Issue refund" : "Reconcile & publish"}
              </Button>
            )}
          </>
        }
      >
        {selected && (
          <div className="space-y-3 text-xs">
            <div className="rounded-md border border-border p-3">
              <Row label="Status" value={<Badge tone={selected.status === "Paid" ? "success" : selected.status === "Failed" ? "destructive" : "info"}>{selected.status}</Badge>} />
              <Row label="Total" value={money(selected.total, store.country)} />
              <Row label="Subtotal" value={money(selected.subtotal, store.country)} />
              <Row label="VAT (18%)" value={money(selected.tax, store.country)} />
              <Row label="Method" value={selected.method} />
              {selected.paidAt && <Row label="Paid at" value={formatDateTime(selected.paidAt)} />}
              {selected.refundedAt && <Row label="Refunded at" value={formatDateTime(selected.refundedAt)} />}
              {selected.failureReason && <Row label="Failure" value={selected.failureReason} />}
            </div>
            {selected.status === "Failed" && (
              <>
                <Alert tone="destructive" title="Failed payment">
                  The job remained a draft and the employer was offered retry. Reconciling publishes it without a second charge.
                </Alert>
                <Field label="Action">
                  <Select value={action} onChange={(e) => setAction(e.target.value as typeof action)}>
                    <option value="reconcile">Reconcile — allocate credits & publish</option>
                    <option value="refund">Refund — return the amount</option>
                  </Select>
                </Field>
                <Field label="Internal note" required>
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Transaction checked with provider…" />
                </Field>
              </>
            )}
            {selected.status === "Paid" && (
              <div className="space-y-2">
                <Field label="Refund context" optional>
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Reason for authorised refund" />
                </Field>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const result = store.resolveInvoice(selected.id, "refund");
                    toast(result.message, result.ok ? "success" : "error");
                    setSelectedId(null);
                  }}
                >
                  <RotateCcw className="h-3 w-3" /> Issue authorised refund
                </Button>
              </div>
            )}
            {store.jobs.find((j) => j.id === selected.jobId) && (
              <Link href={`/jobs/${selected.jobId}`} className="text-[11px] font-medium text-primary hover:underline">
                View public advert →
              </Link>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-1 text-xs last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
