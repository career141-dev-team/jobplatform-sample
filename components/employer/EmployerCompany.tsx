"use client";

import * as React from "react";
import { BadgeCheck, Building2, CheckCircle2, ShieldAlert, Upload } from "lucide-react";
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
  Field,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/shared/ui";

const INDUSTRIES = ["Transport & Logistics", "IT & Software", "Automotive", "Banking & Finance", "Hospitality", "Conglomerate", "Other"];

export function EmployerCompany({ company }: { company: Company }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [form, setForm] = React.useState({
    name: company.name,
    industry: company.industry,
    about: company.about,
    website: company.website,
    locations: company.locations.join(", "),
    contactName: company.contactName,
    workEmail: company.workEmail,
    phone: company.phone,
    registrationNo: company.registrationNo,
    logoColor: company.logoColor,
  });

  const save = () => {
    store.updateCompany(company.id, {
      ...form,
      locations: form.locations.split(",").map((l) => l.trim()).filter(Boolean),
    });
    toast("Company profile updated.", "success");
  };

  const submitDocuments = () => {
    store.updateCompany(company.id, {
      kycComplete: true,
      verificationStatus: "Pending verification",
      missingDetails: [],
    });
    toast("Documents submitted. Verification is now pending — paid postings remain unaffected.", "success");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Company</h1>
          <p className="text-xs text-muted-foreground">
            Public company profile, verification status and hiring locations. Verification never blocks paid posting.
          </p>
        </div>
        <Button size="sm" onClick={save}>Save company profile</Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-3.5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> Company details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Field label="Registered company name" required className="sm:col-span-2">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Industry" required>
                <Select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                  {INDUSTRIES.map((i) => (
                    <option key={i}>{i}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Business registration no." required>
                <Input value={form.registrationNo} onChange={(e) => setForm({ ...form, registrationNo: e.target.value })} />
              </Field>
              <Field label="Contact name" required>
                <Input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
              </Field>
              <Field label="Work email" required>
                <Input type="email" value={form.workEmail} onChange={(e) => setForm({ ...form, workEmail: e.target.value })} />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field label="Website">
                <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </Field>
              <Field label="Hiring locations" optional hint="Comma separated" className="sm:col-span-2">
                <Input value={form.locations} onChange={(e) => setForm({ ...form, locations: e.target.value })} />
              </Field>
              <Field label="About the company" optional className="sm:col-span-2">
                <Textarea rows={4} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Company logo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-md text-sm font-bold text-white"
                style={{ backgroundColor: form.logoColor }}
              >
                {company.initials}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {["#0f766e", "#1d4ed8", "#b45309", "#be123c", "#7c3aed", "#0369a1", "#334155"].map((color) => (
                  <button
                    key={color}
                    onClick={() => setForm({ ...form, logoColor: color })}
                    className={`h-7 w-7 rounded-md border-2 ${form.logoColor === color ? "border-foreground" : "border-transparent"}`}
                    style={{ backgroundColor: color }}
                    aria-label={`Use ${color}`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">Initials are generated from the company name.</p>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Verification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Status</span>
                {company.verified ? (
                  <Badge tone="info" className="gap-1"><BadgeCheck className="h-3 w-3" /> Verified</Badge>
                ) : (
                  <Badge tone="warning" className="gap-1"><ShieldAlert className="h-3 w-3" /> {company.verificationStatus}</Badge>
                )}
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">KYC complete</span>
                <span className="font-medium">{company.kycComplete ? "Yes" : "No"}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Applied</span>
                <span className="font-medium">{formatDate(company.createdAt)}</span>
              </div>
              {company.missingDetails.length > 0 && (
                <div className="rounded-md border border-warning/30 bg-warning-soft/40 p-2 text-[11px]">
                  <p className="font-semibold">Requested by admin</p>
                  <ul className="mt-1 list-disc pl-3 text-muted-foreground">
                    {company.missingDetails.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-md border border-dashed border-border p-3 text-center">
                <Upload className="mx-auto h-4 w-4 text-muted-foreground" />
                <p className="mt-1 text-[11px] text-muted-foreground">Business registration certificate, address proof</p>
                <Button size="sm" variant="outline" className="mt-2" onClick={submitDocuments}>
                  {company.kycComplete ? "Resubmit documents" : "Submit documents"}
                </Button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                The verified badge reflects reviewed KYC only. It does not change whether a paid vacancy can be published.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Team snapshot</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {company.team.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-[11px]">
                  <span>{m.name}</span>
                  <Badge tone="muted">{m.role}</Badge>
                </div>
              ))}
              <a href="/employer/settings" className="mt-1 inline-block text-[11px] font-medium text-primary hover:underline">
                Manage team & permissions →
              </a>
            </CardContent>
          </Card>

          <Alert tone="success" title="Account standing">
            {company.credits.jobPosts} job credit(s) and {company.credits.cvDownloads} CV downloads available until{" "}
            {formatDate(company.credits.expiresAt)}.
          </Alert>
        </aside>
      </div>
    </div>
  );
}
