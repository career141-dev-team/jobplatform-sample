"use client";

import * as React from "react";
import { BadgeCheck, Building2, Mail, MapPin, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Company } from "@/types";
import { formatDate } from "@/lib/utils";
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
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from "@/components/shared/ui";

export function AdminVerification() {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [detailId, setDetailId] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("Business registration certificate and registered office address proof are required.");
  const [status, setStatus] = React.useState<Company["verificationStatus"]>("Verified");

  const companies = store.companies.filter((c) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending") return c.verificationStatus === "Pending verification";
    if (statusFilter === "verified") return c.verified;
    if (statusFilter === "unverified") return !c.verified;
    return true;
  });
  const detail = store.companies.find((c) => c.id === detailId);
  const requestCompany = store.companies.find((c) => c.id === requestId);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Verification</h1>
          <p className="text-xs text-muted-foreground">
            Review company KYC and grant or revoke the verified badge. This never blocks or delays a paid posting.
          </p>
        </div>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-[190px]" aria-label="Filter verification">
          <option value="all">All companies</option>
          <option value="pending">Pending verification</option>
          <option value="verified">Verified</option>
          <option value="unverified">Unverified</option>
        </Select>
      </div>

      <div className="mb-3 grid gap-2.5 sm:grid-cols-3">
        {[
          { label: "Awaiting review", value: store.companies.filter((c) => c.verificationStatus === "Pending verification").length, tone: "warning" },
          { label: "Verified employers", value: store.companies.filter((c) => c.verified).length, tone: "info" },
          { label: "Missing company details", value: store.companies.filter((c) => c.missingDetails.length > 0).length, tone: "destructive" },
        ].map((s) => (
          <Card key={s.label} className="p-3.5">
            <p className="text-[11px] tracking-wide text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-xl font-semibold">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {companies.map((company) => {
          const jobs = store.jobs.filter((j) => j.companyId === company.id);
          const paid = jobs.filter((j) => j.paymentState === "Paid").length;
          return (
            <Card key={company.id} className="flex flex-col">
              <CardContent className="flex-1">
                <div className="flex items-start gap-2.5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
                    style={{ backgroundColor: company.logoColor }}
                  >
                    {company.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{company.name}</p>
                    <p className="text-[11px] text-muted-foreground">{company.industry} · {company.registrationNo}</p>
                    <div className="mt-1">
                      {company.verified ? (
                        <Badge tone="info"><BadgeCheck className="mr-1 h-2.5 w-2.5" /> Verified</Badge>
                      ) : (
                        <Badge tone="warning"><ShieldAlert className="mr-1 h-2.5 w-2.5" /> {company.verificationStatus}</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                  <p className="flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> {company.locations.join(" · ") || "No locations"}</p>
                  <p className="flex items-center gap-1"><Mail className="h-2.5 w-2.5" /> {company.workEmail}</p>
                  <p className="flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> {company.phone || "Not provided"}</p>
                </div>
                {company.missingDetails.length > 0 && (
                  <div className="mt-2 rounded border border-warning/25 bg-warning-soft/40 p-1.5 text-[11px] text-muted-foreground">
                    Missing: {company.missingDetails.join(", ")}
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                  <span>{jobs.length} jobs · {paid} paid</span>
                  <span>Joined {formatDate(company.createdAt)}</span>
                </div>
              </CardContent>
              <div className="flex items-center gap-1.5 border-t border-border px-3 py-2">
                <Button variant="outline" size="sm" onClick={() => setDetailId(company.id)}>
                  Review
                </Button>
                {company.verified ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      store.verifyCompany(company.id, "Revoked", "Verified badge revoked after KYC review.");
                      toast("Verified badge revoked. Employer notified.", "info");
                    }}
                  >
                    Revoke badge
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => {
                      store.verifyCompany(company.id, "Verified");
                      toast("Verified badge granted. Employer notified.", "success");
                    }}
                  >
                    <BadgeCheck className="h-3 w-3" /> Verify
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      {companies.length === 0 && (
        <Card>
          <EmptyState icon={ShieldCheck} title="No companies in this filter" />
        </Card>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? "Company review"}
        description="Verify company details and record a decision. Paid postings continue regardless of badge status."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                if (detail) setRequestId(detail.id);
                setDetailId(null);
              }}
            >
              Request details
            </Button>
            <Button
              onClick={() => {
                if (!detail) return;
                store.verifyCompany(detail.id, status, note);
                toast(status === "Verified" ? "Verified badge granted." : `Status set to ${status}.`, "success");
                setDetailId(null);
              }}
            >
              Save verification status
            </Button>
          </>
        }
      >
        {detail && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {detail.verified ? <Badge tone="info">Currently verified</Badge> : <Badge tone="warning">{detail.verificationStatus}</Badge>}
              <Badge tone="muted">KYC {detail.kycComplete ? "complete" : "incomplete"}</Badge>
              <Badge tone="muted">{detail.hiringCountry}</Badge>
            </div>
            <div className="grid gap-2 rounded-md border border-border p-3 text-xs sm:grid-cols-2">
              <Detail label="Contact name" value={detail.contactName} />
              <Detail label="Work email" value={detail.workEmail} />
              <Detail label="Phone" value={detail.phone || "—"} />
              <Detail label="Registration no." value={detail.registrationNo} />
              <Detail label="Registered office" value={detail.locations.join(", ") || "—"} />
              <Detail label="Applications" value={store.applications.filter((a) => a.companyId === detail.id).length} />
              <Detail label="Jobs posted" value={store.jobs.filter((j) => j.companyId === detail.id).length} />
              <Detail label="Paid invoices" value={store.invoices.filter((i) => i.companyId === detail.id && i.status === "Paid").length} />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{detail.about}</p>
            {detail.missingDetails.length > 0 && (
              <Alert tone="warning" title="Outstanding details">
                {detail.missingDetails.join(", ")}
              </Alert>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Verification status">
                <Select value={status} onChange={(e) => setStatus(e.target.value as Company["verificationStatus"])}>
                  <option>Verified</option>
                  <option>Pending verification</option>
                  <option>Unverified</option>
                  <option>Revoked</option>
                </Select>
              </Field>
              <Field label="Decision note" optional>
                <Input value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
            <Alert tone="info" title="Verification rules">
              The badge reflects reviewed KYC. It never gates publishing, and paid vacancies always remain live while details are
              requested.
            </Alert>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(requestCompany)}
        onClose={() => setRequestId(null)}
        title="Request company details"
        description="The employer receives a notification with your message. Publishing is unaffected."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setRequestId(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!requestCompany) return;
                const result = store.requestCompanyDetails(requestCompany.id, note);
                toast(result.message, "success");
                setRequestId(null);
              }}
            >
              Send request
            </Button>
          </>
        }
      >
        <Field label="What is required?" required>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
        </Field>
      </Modal>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-1">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
