"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Mail,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company } from "@/types";
import { daysUntil, downloadTextFile, formatDate, formatDateTime, money } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  InfoRow,
  LinkButton,
  Modal,
  Select,
  Tabs,
  buttonClass,
  useToast,
} from "@/components/shared/ui";

export function EmployerBilling({
  company,
  invoiceId,
  canManageBilling,
}: {
  company: Company;
  invoiceId?: string;
  canManageBilling: boolean;
}) {
  const store = usePlatformStore();
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("overview");
  const [buyPackageId, setBuyPackageId] = React.useState<string | null>(null);
  const [method, setMethod] = React.useState("Visa •••• 4242");
  const invoices = store.invoices
    .filter((i) => i.companyId === company.id)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const failed = invoices.find((i) => i.status === "Failed");
  const failedJob = failed ? store.jobs.find((j) => j.id === failed.jobId) : null;

  if (invoiceId) {
    const invoice = store.invoices.find((i) => i.id === invoiceId && i.companyId === company.id);
    if (!invoice) {
      return (
        <div className="px-4 py-16">
          <EmptyState
            icon={FileText}
            title="Invoice not found"
            description="This invoice does not belong to your company account."
            action={<LinkButton href="/employer/billing">Back to billing</LinkButton>}
          />
        </div>
      );
    }
    const job = store.jobs.find((j) => j.id === invoice.jobId);
    const pkg = store.packages.find((p) => p.id === invoice.packageId);
    const invoiceText = `CAREER141 — TAX INVOICE
Invoice: ${invoice.number}
Date: ${formatDate(invoice.createdAt)}
Status: ${invoice.status}
Bill to: ${company.name} (${company.workEmail})
${job ? `Vacancy: ${job.title}` : "Credit purchase"}
Package: ${pkg?.name ?? invoice.packageId}
Subtotal: LKR ${invoice.subtotal.toLocaleString()}
VAT (18%): LKR ${invoice.tax.toLocaleString()}
Total: LKR ${invoice.total.toLocaleString()}
Payment method: ${invoice.method}
${invoice.paidAt ? `Paid at: ${formatDateTime(invoice.paidAt)}` : ""}
${invoice.refundedAt ? `Refunded at: ${formatDateTime(invoice.refundedAt)}` : ""}
`;
    return (
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <button onClick={() => router.push("/employer/billing")} className="mb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> Back to billing
        </button>
        <Card className="mx-auto max-w-2xl">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Invoice {invoice.number}</CardTitle>
              <p className="text-xs text-muted-foreground">Issued {formatDate(invoice.createdAt)} · Career141 (Pvt) Ltd</p>
            </div>
            <Badge
              tone={
                invoice.status === "Paid" ? "success" : invoice.status === "Failed" ? "destructive" : invoice.status === "Refunded" ? "info" : "warning"
              }
            >
              {invoice.status}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[11px] tracking-wide text-muted-foreground">Billed to</p>
                <p className="text-xs font-medium">{company.name}</p>
                <p className="text-[11px] text-muted-foreground">{company.workEmail}</p>
                <p className="text-[11px] text-muted-foreground">{company.locations.join(", ")}</p>
              </div>
              <div>
                <p className="text-[11px] tracking-wide text-muted-foreground">Payment</p>
                <p className="text-xs font-medium">{invoice.method}</p>
                {invoice.paidAt && <p className="text-[11px] text-muted-foreground">Paid {formatDateTime(invoice.paidAt)}</p>}
                {invoice.emailedAt && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-success">
                    <Mail className="h-2.5 w-2.5" /> Emailed automatically
                  </p>
                )}
                {invoice.failureReason && <p className="mt-0.5 text-[11px] text-destructive">{invoice.failureReason}</p>}
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Item</th>
                    <th className="px-3 py-2 font-medium">Details</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border">
                    <td className="px-3 py-2">{job ? job.title : `${pkg?.name} credit purchase`}</td>
                    <td className="px-3 py-2 text-[11px] text-muted-foreground">
                      {pkg ? `${pkg.jobCredits} job credits · ${pkg.cvDownloads} CV downloads · ${pkg.validityDays} days` : "—"}
                      {job && <span className="block">Published {job.publishedAt ? formatDateTime(job.publishedAt) : "—"}</span>}
                    </td>
                    <td className="px-3 py-2 text-right">{money(invoice.subtotal, store.country)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="ml-auto max-w-[240px] space-y-1 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(invoice.subtotal, store.country)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">VAT (18%)</span><span>{money(invoice.tax, store.country)}</span></div>
              <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>Total</span><span>{money(invoice.total, store.country)}</span></div>
              <p className="text-[11px] text-muted-foreground">Charged in LKR; display currency applied at checkout.</p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  downloadTextFile(`${invoice.number}.txt`, invoiceText);
                  toast("Invoice downloaded", "success");
                }}
              >
                <Download className="h-3.5 w-3.5" /> Download invoice
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast(`Invoice ${invoice.number} emailed to ${company.workEmail}.`, "success")}
              >
                <Mail className="h-3.5 w-3.5" /> Email again
              </Button>
              {job && (
                <Link href={`/employer/jobs/${job.id}`} className={buttonClass("ghost", "sm")}>
                  Open vacancy
                </Link>
              )}
            </div>
            {invoice.status === "Refunded" && (
              <Alert tone="info" title="Refund completed">
                Refunded on {formatDate(invoice.refundedAt ?? "")}. Credit allocation was adjusted by the finance team.
              </Alert>
            )}
            {invoice.status === "Failed" && failedJob && (
              <Alert tone="destructive" title="This payment failed">
                The job stayed as a draft. Retry from the job checkout — your details are preserved.
                <div className="mt-2">
                  <Link href={`/employer/jobs/${failedJob.id}`} className={buttonClass("destructive", "sm")}>
                    <RefreshCw className="h-3 w-3" /> Retry payment
                  </Link>
                </div>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Billing</h1>
          <p className="text-xs text-muted-foreground">Packages, credits, expiry, invoices and payment history.</p>
        </div>
        <Badge tone="muted">Account: {company.workEmail}</Badge>
      </div>

      {failed && (
        <div className="mb-3 flex flex-col gap-2 rounded-md border border-destructive/25 bg-destructive-soft/40 px-3.5 py-2.5 sm:flex-row sm:items-center">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
          <div className="flex-1 text-xs leading-relaxed">
            <span className="font-semibold">Payment failed on invoice {failed.number}.</span>{" "}
            <span className="text-muted-foreground">
              {failed.failureReason}. {failedJob ? `“${failedJob.title}” is saved as a draft.` : ""} Retry without re-entering job details.
            </span>
          </div>
          {failedJob && (
            <Link href={`/employer/jobs/${failedJob.id}`} className={buttonClass("destructive", "sm")}>
              Retry payment
            </Link>
          )}
        </div>
      )}

      <div className="mb-3 grid gap-2.5 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs tracking-wide text-muted-foreground">Job credits</p>
          <p className="mt-1 text-xl font-semibold">{company.credits.jobPosts}</p>
          <p className="text-[11px] text-muted-foreground">Use at checkout instead of paying</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs tracking-wide text-muted-foreground">CV downloads left</p>
          <p className="mt-1 text-xl font-semibold">{company.credits.cvDownloads}</p>
          <p className="text-[11px] text-muted-foreground">Each download notifies the candidate once</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs tracking-wide text-muted-foreground">Allowance expires</p>
          <p className="mt-1 text-xl font-semibold">{formatDate(company.credits.expiresAt)}</p>
          <p className="text-[11px] text-muted-foreground">
            {daysUntil(company.credits.expiresAt) > 0 ? `${daysUntil(company.credits.expiresAt)} days remaining` : "Expired"}
          </p>
        </Card>
      </div>

      <Tabs
        tabs={[
          { id: "overview", label: "Invoices", count: invoices.length },
          { id: "packages", label: "Buy credits" },
          { id: "history", label: "Payment history" },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "overview" && (
        <Card>
          <CardHeader>
            <CardTitle>Invoices & receipts</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Invoice</th>
                  <th className="px-3 py-2 font-medium">Item</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Method</th>
                  <th className="px-3 py-2 font-medium">Total</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((invoice) => {
                  const job = store.jobs.find((j) => j.id === invoice.jobId);
                  return (
                    <tr key={invoice.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2 font-medium">{invoice.number}</td>
                      <td className="px-3 py-2">{job ? job.title : "Credit purchase"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{formatDate(invoice.createdAt)}</td>
                      <td className="px-3 py-2 text-muted-foreground">{invoice.method}</td>
                      <td className="px-3 py-2">{money(invoice.total, store.country)}</td>
                      <td className="px-3 py-2">
                        <Badge
                          tone={
                            invoice.status === "Paid" ? "success" : invoice.status === "Failed" ? "destructive" : invoice.status === "Refunded" ? "info" : "warning"
                          }
                        >
                          {invoice.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Link href={`/employer/billing/${invoice.id}`} className="text-[11px] font-medium text-primary hover:underline">
                          View / download
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {invoices.length === 0 && <EmptyState icon={FileText} title="No invoices yet" description="Invoices appear after a successful checkout or credit purchase." />}
        </Card>
      )}

      {tab === "packages" && (
        <div>
          {!canManageBilling && (
            <div className="mb-2">
              <Alert tone="warning">Your team role cannot manage billing. The account owner can purchase packages in Settings.</Alert>
            </div>
          )}
          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4">
            {store.packages.filter((p) => p.active).map((pkg) => (
              <Card key={pkg.id} className={`flex flex-col p-4 ${pkg.featured ? "border-primary/40 ring-1 ring-primary/20" : ""}`}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">{pkg.name}</p>
                  {pkg.featured && <Badge tone="primary">Popular</Badge>}
                </div>
                <p className="mt-1.5 text-lg font-semibold">{money(pkg.price, store.country)}</p>
                <p className="text-[11px] text-muted-foreground">{pkg.description}</p>
                <ul className="mt-2 flex-1 space-y-1 text-[11px] text-muted-foreground">
                  <li className="flex items-center gap-1"><CheckCircle2 className="h-2.5 w-2.5 text-success" /> {pkg.jobCredits} job credits</li>
                  <li className="flex items-center gap-1"><CheckCircle2 className="h-2.5 w-2.5 text-success" /> {pkg.cvDownloads} CV downloads</li>
                  <li className="flex items-center gap-1"><CheckCircle2 className="h-2.5 w-2.5 text-success" /> Valid {pkg.validityDays} days</li>
                </ul>
                <Button
                  size="sm"
                  className="mt-3"
                  disabled={!canManageBilling}
                  onClick={() => setBuyPackageId(pkg.id)}
                >
                  <CreditCard className="h-3 w-3" /> Buy package
                </Button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "history" && (
        <Card>
          <CardHeader>
            <CardTitle>Payment history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2 text-xs last:border-0">
                <div>
                  <p className="font-medium">{invoice.status} · {invoice.number}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDateTime(invoice.paidAt ?? invoice.createdAt)} · {invoice.method}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{money(invoice.total, store.country)}</span>
                  <Link href={`/employer/billing/${invoice.id}`} className={buttonClass("outline", "sm")}>
                    Receipt
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal
        open={Boolean(buyPackageId)}
        onClose={() => setBuyPackageId(null)}
        title="Confirm package purchase"
        description="This is a simulated secure checkout. No real card is charged."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setBuyPackageId(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!buyPackageId) return;
                const result = store.purchasePackage(company.id, buyPackageId, method);
                toast(result.message, result.ok ? "success" : "error");
                setBuyPackageId(null);
                if (result.id) router.push(`/employer/billing/${result.id}`);
              }}
            >
              Pay & add credits
            </Button>
          </>
        }
      >
        {(() => {
          const pkg = store.packages.find((p) => p.id === buyPackageId);
          if (!pkg) return null;
          const subtotal = Math.round(pkg.price / 1.18);
          return (
            <div className="space-y-3">
              <div className="rounded-md border border-border p-3 text-xs">
                <p className="font-semibold">{pkg.name}</p>
                <p className="text-[11px] text-muted-foreground">{pkg.description}</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{money(subtotal, store.country)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">VAT (18%)</span><span>{money(pkg.price - subtotal, store.country)}</span></div>
                  <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>Total</span><span>{money(pkg.price, store.country)}</span></div>
                </div>
              </div>
              <Select value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Payment method">
                <option>Visa •••• 4242</option>
                <option>Mastercard •••• 8811</option>
                <option>Bank transfer</option>
              </Select>
              <p className="text-[11px] text-muted-foreground">Credits are added immediately and an invoice is generated and emailed.</p>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
