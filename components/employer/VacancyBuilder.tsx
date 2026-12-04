"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Collection, Company, EmploymentType, Job, ScreeningQuestion, WorkArrangement } from "@/types";
import { daysFromNow, formatDate, money, timeAgo, uid } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  Input,
  LinkButton,
  Progress,
  Select,
  Textarea,
  buttonClass,
  useToast,
} from "@/components/shared/ui";
import { JobCard } from "@/components/shared/JobBits";

const JOB_FUNCTIONS = ["Accounting", "Procurement", "IT & Software", "Automotive", "Banking", "Hospitality", "Marketing"];
const INDUSTRIES = ["Transport & Logistics", "IT & Software", "Automotive", "Banking & Finance", "Hospitality", "Conglomerate", "Other"];
const DISTRICTS: Record<string, string[]> = {
  Western: ["Colombo", "Gampaha", "Kalutara"],
  Central: ["Kandy", "Matale", "Nuwara Eliya"],
  Southern: ["Galle", "Matara", "Hambantota"],
  "North Western": ["Kurunegala", "Puttalam"],
  Northern: ["Jaffna", "Kilinochchi"],
  Eastern: ["Trincomalee", "Batticaloa"],
};
const GRADIENTS = [
  { id: "amber", label: "Amber / rose", value: "from-amber-500 via-orange-600 to-rose-600", accent: "#b45309" },
  { id: "teal", label: "Teal / slate", value: "from-teal-600 via-emerald-600 to-slate-800", accent: "#0f766e" },
  { id: "blue", label: "Blue / indigo", value: "from-sky-600 via-blue-700 to-indigo-800", accent: "#1d4ed8" },
  { id: "rose", label: "Rose / plum", value: "from-rose-500 via-pink-600 to-purple-700", accent: "#be123c" },
];
const steps = ["Job details", "Requirements & content", "Application settings", "Preview & publish"];

interface FormState {
  title: string;
  jobFunction: string;
  industry: string;
  province: string;
  district: string;
  city: string;
  islandWide: boolean;
  workArrangement: WorkArrangement;
  employmentType: EmploymentType;
  headcount: number;
  deadline: string;
  expMode: "exact" | "minimum" | "range";
  expMin: number;
  expMax: number;
  requiredSkills: string[];
  preferredSkills: string[];
  education: string;
  salaryMin: number;
  salaryMax: number;
  benefits: string[];
  description: string;
  responsibilities: string;
  collections: Collection[];
  artworkEnabled: boolean;
  artworkTagline: string;
  artworkGradient: string;
  campaignId: string;
  campaignName: string;
  applicationMode: "cv" | "questions" | "both";
  questions: ScreeningQuestion[];
  notificationRecipients: string[];
}

function toForm(job: Job): FormState {
  return {
    title: job.title,
    jobFunction: job.jobFunction,
    industry: job.industry,
    province: job.location.province,
    district: job.location.district,
    city: job.location.city,
    islandWide: job.location.islandWide,
    workArrangement: job.workArrangement,
    employmentType: job.employmentType,
    headcount: job.headcount,
    deadline: job.deadline.slice(0, 10),
    expMode: job.experience.mode,
    expMin: job.experience.min,
    expMax: job.experience.max ?? job.experience.min + 3,
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    education: job.education,
    salaryMin: job.salary.min,
    salaryMax: job.salary.max,
    benefits: job.benefits,
    description: job.description,
    responsibilities: job.responsibilities.join("\n"),
    collections: job.collections,
    artworkEnabled: Boolean(job.artwork),
    artworkTagline: job.artwork?.tagline ?? "",
    artworkGradient: job.artwork?.gradient ?? GRADIENTS[0].value,
    campaignId: job.campaignId ?? "",
    campaignName: job.campaignName ?? "",
    applicationMode: job.applicationMode,
    questions: job.questions,
    notificationRecipients: job.notificationRecipients,
  };
}

const defaultForm: FormState = {
  title: "",
  jobFunction: "Procurement",
  industry: "Transport & Logistics",
  province: "Western",
  district: "Colombo",
  city: "Colombo 02",
  islandWide: false,
  workArrangement: "Hybrid",
  employmentType: "Full-time",
  headcount: 1,
  deadline: daysFromNow(30).slice(0, 10),
  expMode: "minimum",
  expMin: 3,
  expMax: 6,
  requiredSkills: [],
  preferredSkills: [],
  education: "Bachelor's degree or equivalent professional experience",
  salaryMin: 120000,
  salaryMax: 180000,
  benefits: [],
  description: "",
  responsibilities: "",
  collections: [],
  artworkEnabled: false,
  artworkTagline: "",
  artworkGradient: GRADIENTS[0].value,
  campaignId: "",
  campaignName: "",
  applicationMode: "both",
  questions: [],
  notificationRecipients: ["Talent Acquisition"],
};

export function VacancyBuilder({ company, jobId }: { company: Company; jobId?: string }) {
  const store = usePlatformStore();
  const router = useRouter();
  const { toast } = useToast();
  const existing = jobId ? store.jobs.find((j) => j.id === jobId) : undefined;
  const [id] = React.useState(existing?.id ?? jobId ?? uid("job"));
  const [form, setForm] = React.useState<FormState>(existing ? toForm(existing) : defaultForm);
  const [step, setStep] = React.useState(existing && existing.publicationState === "Draft" ? 3 : 0);
  const [packageId, setPackageId] = React.useState(existing?.packageId ?? "pkg-growth");
  const [method, setMethod] = React.useState("Visa •••• 4242");
  const [useCredit, setUseCredit] = React.useState(false);
  const [errors, setErrors] = React.useState<string[]>([]);
  const [savedAt, setSavedAt] = React.useState<string | null>(null);
  const [publishing, setPublishing] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState("");
  const [publishedInvoice, setPublishedInvoice] = React.useState<string | null>(null);

  if (jobId && !existing) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-sm font-medium">Vacancy not found</p>
        <LinkButton href="/employer/jobs" className="mt-3">
          Back to jobs
        </LinkButton>
      </div>
    );
  }

  const activeJobs = store.jobs.filter((j) => j.companyId === company.id);
  const campaigns = Array.from(
    new Map(
      activeJobs
        .filter((j) => j.campaignId)
        .map((j) => [j.campaignId as string, { id: j.campaignId as string, name: j.campaignName ?? "Campaign", artwork: j.artwork }]),
    ).values(),
  );
  const liveJob = existing?.publicationState === "Live";
  const editOnly = Boolean(liveJob);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const buildJob = (overrides: Partial<Job> = {}): Job => {
    const artworkConfig = GRADIENTS.find((g) => g.value === form.artworkGradient) ?? GRADIENTS[0];
    const base: Job = existing ?? {
      id,
      title: form.title,
      companyId: company.id,
      jobFunction: form.jobFunction,
      industry: form.industry,
      location: { country: "LK", province: form.province, district: form.district, city: form.city, islandWide: form.islandWide },
      workArrangement: form.workArrangement,
      employmentType: form.employmentType,
      headcount: form.headcount,
      deadline: form.deadline,
      experience: { mode: form.expMode, min: form.expMin, max: form.expMode === "range" ? form.expMax : undefined },
      requiredSkills: [],
      preferredSkills: [],
      education: "",
      salary: { min: 0, max: 0, period: "month" },
      benefits: [],
      description: "",
      responsibilities: [],
      collections: [],
      applicationMode: "both",
      questions: [],
      notificationRecipients: [],
      paymentState: "Pending",
      publicationState: "Draft",
      packageId,
      usedCredit: false,
      createdAt: new Date().toISOString(),
      views: 0,
    };
    return {
      ...base,
      title: form.title.trim(),
      jobFunction: form.jobFunction,
      industry: form.industry,
      location: {
        country: "LK",
        province: form.province,
        district: form.district,
        city: form.islandWide ? "Island Wide" : form.city,
        islandWide: form.islandWide,
      },
      workArrangement: form.workArrangement,
      employmentType: form.employmentType,
      headcount: form.headcount,
      deadline: form.deadline ? new Date(form.deadline).toISOString() : daysFromNow(30),
      experience: {
        mode: form.expMode,
        min: form.expMin,
        max: form.expMode === "range" ? form.expMax : undefined,
      },
      requiredSkills: form.requiredSkills,
      preferredSkills: form.preferredSkills,
      education: form.education,
      salary: { min: form.salaryMin, max: form.salaryMax, period: "month" },
      benefits: form.benefits,
      description: form.description,
      responsibilities: form.responsibilities.split("\n").map((r) => r.trim()).filter(Boolean),
      collections: form.collections,
      applicationMode: form.applicationMode,
      questions: form.questions,
      notificationRecipients: form.notificationRecipients,
      artwork: form.artworkEnabled
        ? { gradient: form.artworkGradient, tagline: form.artworkTagline || form.title, accent: artworkConfig.accent }
        : undefined,
      campaignId: form.campaignId || undefined,
      campaignName: form.campaignName || undefined,
      packageId,
      ...overrides,
    };
  };

  const validate = (current: number) => {
    const found: string[] = [];
    if (current === 0) {
      if (!form.title.trim()) found.push("Job title is required.");
      if (!form.islandWide && !form.city.trim()) found.push("City is required, or mark the role Island Wide.");
      if (!form.deadline) found.push("Application deadline is required.");
    }
    if (current === 1) {
      if (form.requiredSkills.length === 0) found.push("Add at least one required skill.");
      if (form.salaryMin <= 0 || form.salaryMax <= 0) found.push("Salary range is required.");
      if (form.salaryMax < form.salaryMin) found.push("Maximum salary must be at least the minimum.");
      if (form.description.trim().length < 30) found.push("Add a job description of at least 30 characters.");
    }
    if (current === 2) {
      if (form.applicationMode !== "cv" && form.questions.length === 0) found.push("Add at least one screening question, or choose CV only.");
      if (form.questions.some((q) => !q.question.trim())) found.push("Every screening question needs text.");
      if (form.notificationRecipients.length === 0) found.push("Add at least one notification recipient.");
    }
    if (current === 3) {
      if (!packageId) found.push("Choose a package or use a credit.");
      if (!useCredit && !method) found.push("Choose a payment method.");
    }
    setErrors(found);
    return found.length === 0;
  };

  const saveDraft = (nextStep?: number, silent = false) => {
    const job = buildJob();
    store.saveJob(job);
    setSavedAt(new Date().toISOString());
    if (!silent) toast("Draft saved. You can come back without losing progress.", "info");
    if (nextStep !== undefined) setStep(nextStep);
  };

  const continueStep = () => {
    if (!validate(step)) return;
    saveDraft(Math.min(step + 1, 3), true);
    setStep((s) => Math.min(s + 1, 3));
  };

  const publish = (outcome: "success" | "failed") => {
    if (!validate(3)) return;
    setPaymentError("");
    setPublishing(true);
    const job = buildJob();
    store.saveJob(job);
    setTimeout(() => {
      const result = store.publishJob({
        jobId: id,
        packageId,
        method,
        outcome,
        useCredit: useCredit && outcome === "success",
      });
      setPublishing(false);
      if (!result.ok) {
        setPaymentError(result.message);
        toast(result.message, "error");
        return;
      }
      setPublishedInvoice(result.id ?? null);
      toast(result.message, "success");
    }, 800);
  };

  const saveLiveChanges = () => {
    store.saveJob(buildJob());
    toast("Live vacancy updated. Candidates see the new details immediately.", "success");
    router.push("/employer/jobs");
  };

  if (publishedInvoice) {
    const invoice = store.invoices.find((i) => i.id === publishedInvoice);
    return (
      <div className="px-4 py-12">
        <Card className="mx-auto max-w-xl p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-success/25 bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[20px] font-semibold tracking-[-0.02em]">Payment received — job is now live</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {form.title} is live on Career141. Invoice {invoice?.number} has been generated and emailed automatically. No admin
            approval was required.
          </p>
          <div className="mt-5 grid gap-2 rounded-lg border border-border bg-muted/30 p-3.5 text-left text-[11px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Publication</span>
              <Badge tone="success">Live</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment</span>
              <Badge tone="success">Paid</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice</span>
              <span className="font-medium">{invoice?.number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="font-medium">{money(invoice?.total ?? 0, store.country)}</span>
            </div>
          </div>
          <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href={`/employer/billing/${publishedInvoice}`} className={buttonClass("primary", "md")}>
              <FileText className="h-4 w-4" /> View invoice
            </Link>
            <Link href="/employer/jobs" className={buttonClass("outline", "md")}>
              Manage jobs
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const draftPreview = buildJob();

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <button onClick={() => router.push("/employer/jobs")} className="mb-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> Back to jobs
      </button>

      <div className="mb-4 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">
            {jobId ? "Edit vacancy" : "Post a vacancy"}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5">
              <span className={savedAt ? "h-1.5 w-1.5 rounded-full bg-accent" : "h-1.5 w-1.5 rounded-full bg-muted-foreground/40"} />
              {savedAt
                ? `Draft saved ${timeAgo(savedAt)}`
                : "Draft saved automatically as you type"}
            </span>
            <span className="hidden sm:inline">Required fields marked *</span>
          </div>
        </div>
        <div className="flex gap-2">
          {!editOnly && (
            <Button variant="outline" size="sm" onClick={() => saveDraft(undefined)}>
              <Save className="h-3.5 w-3.5" /> Save draft
            </Button>
          )}
          {editOnly && (
            <Button size="sm" onClick={saveLiveChanges}>
              <Save className="h-3.5 w-3.5" /> Save live changes
            </Button>
          )}
        </div>
      </div>

      {editOnly && (
        <div className="mb-3">
          <Alert tone="success" title="This vacancy is live">
            Changes publish immediately once saved. Payment is already complete; no checkout is required for edits.
          </Alert>
        </div>
      )}

      <div className="mb-4 rounded-xl border border-border bg-card p-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {steps.map((label, i) => (
            <React.Fragment key={label}>
              <button
                onClick={() => {
                  if (i < step && !editOnly) setStep(i);
                }}
                disabled={i > step || editOnly}
                className={`flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 text-left transition ${
                  i === step ? "bg-muted/50" : ""
                } ${i < step && !editOnly ? "hover:bg-muted/40" : ""}`}
              >
                <span
                  className={`tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${
                    i < step
                      ? "border-accent/30 bg-accent/10 text-accent"
                      : i === step
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {i < step ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
                    Step {i + 1}
                  </span>
                  <span
                    className={`block truncate text-[11px] leading-tight ${
                      i === step ? "font-semibold text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </span>
                </span>
              </button>
              {i < steps.length - 1 && (
                <span className={`h-px min-w-[8px] flex-1 ${i < step ? "bg-accent/40" : "bg-border"}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {errors.length > 0 && (
        <div className="mb-3">
          <Alert tone="destructive" title="Please fix the following">
            <ul className="list-disc pl-4">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader>
            <CardTitle>
              Step {step + 1} of 4 · {steps[step]}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {step === 0 && "Role basics. Function, industry, location and contract type drive search and filters."}
              {step === 1 && "Exact, minimum or ranged experience. Required and preferred skills are kept separate."}
              {step === 2 && "Choose CV only, questions only or both. Mark which questions are required."}
              {step === 3 && "Review the advert, choose a package and pay. Successful payment publishes immediately."}
            </p>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {step === 0 && (
              <>
                <Field label="Job title" required>
                  <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Procurement Executive" />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Job function" required>
                    <Select value={form.jobFunction} onChange={(e) => set("jobFunction", e.target.value)}>
                      {JOB_FUNCTIONS.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Industry" required>
                    <Select value={form.industry} onChange={(e) => set("industry", e.target.value)}>
                      {INDUSTRIES.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="rounded-md border border-border p-3">
                  <p className="mb-2 text-xs font-semibold">Location</p>
                  <Checkbox
                    checked={form.islandWide}
                    onChange={(e) => set("islandWide", e.target.checked)}
                    label="Island Wide role"
                    description="Candidates anywhere in Sri Lanka can apply."
                  />
                  {!form.islandWide && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      <Field label="Province" required>
                        <Select
                          value={form.province}
                          onChange={(e) => {
                            const province = e.target.value;
                            setForm((f) => ({
                              ...f,
                              province,
                              district: DISTRICTS[province]?.[0] ?? "",
                              city: "",
                            }));
                          }}
                        >
                          {Object.keys(DISTRICTS).map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="District" required>
                        <Select value={form.district} onChange={(e) => set("district", e.target.value)}>
                          {(DISTRICTS[form.province] ?? []).map((d) => (
                            <option key={d}>{d}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="City / area" required>
                        <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Colombo 02" />
                      </Field>
                    </div>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Workplace" required>
                    <Select value={form.workArrangement} onChange={(e) => set("workArrangement", e.target.value as WorkArrangement)}>
                      {["Onsite", "Hybrid", "Remote"].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Employment type" required>
                    <Select value={form.employmentType} onChange={(e) => set("employmentType", e.target.value as EmploymentType)}>
                      {["Full-time", "Part-time", "Internship", "Contract"].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Headcount" required hint="How many people will this vacancy hire?">
                    <Input
                      type="number"
                      min={1}
                      value={form.headcount}
                      onChange={(e) => set("headcount", Math.max(1, Number(e.target.value)))}
                    />
                  </Field>
                  <Field label="Application deadline" required>
                    <Input type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} />
                  </Field>
                </div>
                <Field label="Opportunity collections" optional hint="One job can appear in several relevant collections.">
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {(["Fresh Graduates", "Return-to-Work", "Disability-Inclusive", "Forces Transition"] as Collection[]).map((c) => (
                      <Checkbox
                        key={c}
                        checked={form.collections.includes(c)}
                        onChange={() =>
                          set(
                            "collections",
                            form.collections.includes(c) ? form.collections.filter((x) => x !== c) : [...form.collections, c],
                          )
                        }
                        label={c}
                      />
                    ))}
                  </div>
                </Field>
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Experience mode" required>
                    <Select value={form.expMode} onChange={(e) => set("expMode", e.target.value as FormState["expMode"])}>
                      <option value="exact">Exact</option>
                      <option value="minimum">Minimum</option>
                      <option value="range">Ranged</option>
                    </Select>
                  </Field>
                  <Field label={form.expMode === "range" ? "Minimum years" : "Years"} required>
                    <Input
                      type="number"
                      min={0}
                      value={form.expMin}
                      onChange={(e) => set("expMin", Number(e.target.value))}
                    />
                  </Field>
                  {form.expMode === "range" && (
                    <Field label="Maximum years" required>
                      <Input
                        type="number"
                        min={form.expMin}
                        value={form.expMax}
                        onChange={(e) => set("expMax", Number(e.target.value))}
                      />
                    </Field>
                  )}
                </div>

                <ChipEditor
                  label="Required skills"
                  required
                  hint="Used in explainable matching. Keep these specific."
                  values={form.requiredSkills}
                  onChange={(v) => set("requiredSkills", v)}
                />
                <ChipEditor
                  label="Preferred skills"
                  hint="Nice-to-have. Shown separately from required qualifications."
                  values={form.preferredSkills}
                  onChange={(v) => set("preferredSkills", v)}
                />

                <Field label="Education" optional>
                  <Input value={form.education} onChange={(e) => set("education", e.target.value)} />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Monthly salary minimum (LKR)" required hint="Advertised as a monthly range.">
                    <Input
                      type="number"
                      min={0}
                      value={form.salaryMin}
                      onChange={(e) => set("salaryMin", Number(e.target.value))}
                    />
                  </Field>
                  <Field label="Monthly salary maximum (LKR)" required>
                    <Input
                      type="number"
                      min={0}
                      value={form.salaryMax}
                      onChange={(e) => set("salaryMax", Number(e.target.value))}
                    />
                  </Field>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Candidates currently see this as {money(form.salaryMin, store.country)} – {money(form.salaryMax, store.country)} /mo.
                </p>

                <ChipEditor label="Benefits" values={form.benefits} onChange={(v) => set("benefits", v)} placeholder="Medical cover, bonus…" />

                <Field label="Job description" required>
                  <Textarea
                    rows={5}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    placeholder="Describe the role, team and impact."
                  />
                </Field>
                <Field label="Responsibilities" optional hint="One per line.">
                  <Textarea
                    rows={4}
                    value={form.responsibilities}
                    onChange={(e) => set("responsibilities", e.target.value)}
                    placeholder={"Own category strategy\nRun RFQ cycles"}
                  />
                </Field>

                <div className="rounded-md border border-border p-3">
                  <Checkbox
                    checked={form.artworkEnabled}
                    onChange={(e) => set("artworkEnabled", e.target.checked)}
                    label="Add campaign artwork"
                    description="Optional banner on the advert. Required for consolidated campaigns."
                  />
                  {form.artworkEnabled && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <Field label="Artwork tagline">
                        <Input value={form.artworkTagline} onChange={(e) => set("artworkTagline", e.target.value)} placeholder="Keep Sri Lanka moving" />
                      </Field>
                      <Field label="Artwork style">
                        <Select value={form.artworkGradient} onChange={(e) => set("artworkGradient", e.target.value)}>
                          {GRADIENTS.map((g) => (
                            <option key={g.id} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <div className={`sm:col-span-2 rounded-md bg-gradient-to-r ${form.artworkGradient} px-3 py-2 text-white`}>
                        <p className="text-[11px] tracking-widest opacity-80">{form.campaignName || "Campaign preview"}</p>
                        <p className="text-xs font-semibold">{form.artworkTagline || form.title || "Your campaign tagline"}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="rounded-md border border-border p-3">
                  <Field label="Consolidated campaign" optional hint="Share artwork across roles. Each role keeps separate requirements and applicants.">
                    <Select
                      value={form.campaignId}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "new") {
                          setForm((f) => ({ ...f, campaignId: `campaign-${id}`, campaignName: f.campaignName || "New campaign" }));
                          return;
                        }
                        const campaign = campaigns.find((c) => c.id === value);
                        setForm((f) => ({
                          ...f,
                          campaignId: value,
                          campaignName: campaign?.name ?? "",
                          artworkEnabled: campaign ? true : f.artworkEnabled,
                          artworkTagline: campaign?.artwork?.tagline ?? f.artworkTagline,
                          artworkGradient: campaign?.artwork?.gradient ?? f.artworkGradient,
                        }));
                      }}
                    >
                      <option value="">No campaign — standalone advert</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      <option value="new">+ New campaign</option>
                    </Select>
                  </Field>
                  {form.campaignId && (
                    <Field label="Campaign name" required className="mt-2">
                      <Input value={form.campaignName} onChange={(e) => set("campaignName", e.target.value)} />
                    </Field>
                  )}
                  {form.campaignId && (
                    <p className="mt-1 rounded bg-warning-soft/60 p-2 text-[11px] leading-relaxed text-muted-foreground">
                      Campaign artwork will be shared. Technician, Service Advisor and Manager stay separate searchable roles with
                      separate applicant lists. Charging is defined per role.
                    </p>
                  )}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="rounded-md border border-border p-3">
                  <p className="mb-2 text-xs font-semibold">How should candidates apply?</p>
                  <div className="space-y-1.5">
                    {[
                      { id: "cv", label: "CV only", desc: "Candidates submit a CV snapshot with their contact details." },
                      { id: "questions", label: "Questions only", desc: "No CV required; every applicant answers your screening questions." },
                      { id: "both", label: "CV and questions", desc: "Recommended. CV snapshot plus required screening answers." },
                    ].map((option) => (
                      <label
                        key={option.id}
                        className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 ${
                          form.applicationMode === option.id ? "border-primary bg-primary-soft/40" : "border-border"
                        }`}
                      >
                        <input
                          type="radio"
                          checked={form.applicationMode === option.id}
                          onChange={() => set("applicationMode", option.id as FormState["applicationMode"])}
                          className="mt-1 accent-[hsl(var(--primary))]"
                        />
                        <div>
                          <p className="text-xs font-medium">{option.label}</p>
                          <p className="text-[11px] text-muted-foreground">{option.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {form.applicationMode !== "cv" && (
                  <div className="rounded-md border border-border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold">Screening questions</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          set("questions", [
                            ...form.questions,
                            { id: uid("q"), question: "", required: true, type: "text" },
                          ])
                        }
                      >
                        <Plus className="h-3 w-3" /> Add question
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {form.questions.map((q, index) => (
                        <div key={q.id} className="rounded border border-border p-2">
                          <div className="flex items-start gap-2">
                            <span className="mt-1 text-[11px] text-muted-foreground">{index + 1}.</span>
                            <Input
                              value={q.question}
                              onChange={(e) =>
                                set(
                                  "questions",
                                  form.questions.map((x) => (x.id === q.id ? { ...x, question: e.target.value } : x)),
                                )
                              }
                              placeholder="e.g. Do you have hands-on SAP MM experience?"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => set("questions", form.questions.filter((x) => x.id !== q.id))}
                              aria-label="Remove question"
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 pl-4">
                            <Checkbox
                              checked={q.required}
                              onChange={(e) =>
                                set(
                                  "questions",
                                  form.questions.map((x) => (x.id === q.id ? { ...x, required: e.target.checked } : x)),
                                )
                              }
                              label="Required"
                            />
                            <select
                              value={q.type}
                              onChange={(e) =>
                                set(
                                  "questions",
                                  form.questions.map((x) =>
                                    x.id === q.id ? { ...x, type: e.target.value as ScreeningQuestion["type"] } : x,
                                  ),
                                )
                              }
                              className="h-7 rounded border border-input bg-card px-1.5 text-[11px]"
                              aria-label="Answer type"
                            >
                              <option value="text">Free text</option>
                              <option value="yesno">Yes / No</option>
                            </select>
                          </div>
                        </div>
                      ))}
                      {form.questions.length === 0 && (
                        <p className="rounded border border-dashed border-border p-3 text-center text-[11px] text-muted-foreground">
                          No questions yet. Add at least one for question-based applications.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <ChipEditor
                  label="Notification recipients"
                  required
                  hint="Who receives new-application alerts? Add emails or team labels."
                  values={form.notificationRecipients}
                  onChange={(v) => set("notificationRecipients", v)}
                  placeholder="talent@company.lk"
                />

                <Alert tone="info" title="Screening vs CV relevance">
                  Screening answers are shown next to CV evidence. Requirements are never auto-rejected on an unexplained score.
                </Alert>
              </>
            )}

            {step === 3 && (
              <>
                {existing?.paymentState === "Failed" && (
                  <Alert tone="destructive" title="Previous payment failed">
                    {paymentError || "The card was declined. Your job details are intact — choose a method and retry. You will not be charged twice."}
                  </Alert>
                )}
                {paymentError && !existing?.paymentState?.includes("Failed") && (
                  <Alert tone="destructive" title="Payment failed">{paymentError}</Alert>
                )}

                {!editOnly && (
                  <>
                    <div>
                      <p className="mb-1.5 text-xs font-semibold">Choose a package</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {store.packages
                          .filter((p) => p.active && p.jobCredits > 0)
                          .map((pkg) => (
                            <button
                              key={pkg.id}
                              onClick={() => {
                                setPackageId(pkg.id);
                                setUseCredit(false);
                              }}
                              className={`relative rounded-lg border p-3 text-left transition ${
                                packageId === pkg.id && !useCredit
                                  ? "border-foreground/30 bg-muted/40 ring-1 ring-foreground/10"
                                  : "border-border hover:border-muted-foreground/30"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[12px] font-semibold">{pkg.name}</p>
                                {pkg.featured && <Badge tone="success">Popular</Badge>}
                              </div>
                              <p className="tnum mt-1 text-[15px] font-semibold tracking-[-0.02em]">
                                {money(pkg.price, store.country)}
                              </p>
                              <p className="mt-0.5 pr-5 text-[10px] leading-relaxed text-muted-foreground">
                                {pkg.jobCredits} job credit{pkg.jobCredits === 1 ? "" : "s"} · {pkg.cvDownloads} CV downloads ·{" "}
                                {pkg.validityDays} days
                              </p>
                              {packageId === pkg.id && !useCredit && (
                                <span className="absolute bottom-2.5 right-2.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-foreground text-background">
                                  <Check className="h-2 w-2" />
                                </span>
                              )}
                            </button>
                          ))}
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Prices shown in {store.country === "LK" ? "LKR" : `converted ${money(1, store.country).split(" ")[0]}`}, VAT included.
                      </p>
                    </div>

                    {company.credits.jobPosts > 0 && (
                      <div className="flex items-start justify-between gap-3 rounded-md border border-success/30 bg-success-soft/40 p-3">
                        <div>
                          <p className="text-xs font-semibold">Use an available job credit</p>
                          <p className="text-[11px] text-muted-foreground">
                            {company.credits.jobPosts} credit{company.credits.jobPosts === 1 ? "" : "s"} available · expires{" "}
                            {formatDate(company.credits.expiresAt)}. No payment will be taken.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={useCredit}
                          onChange={(e) => setUseCredit(e.target.checked)}
                          className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                          aria-label="Use job credit"
                        />
                      </div>
                    )}

                    <div className="overflow-hidden rounded-lg border border-border">
                      <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[12px] font-semibold">
                          <CreditCard className="h-3.5 w-3.5" /> Order summary
                        </p>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Secure checkout
                        </span>
                      </div>
                      {!useCredit ? (
                        <div className="p-3.5">
                          {(() => {
                            const pkg = store.packages.find((p) => p.id === packageId);
                            const total = pkg?.price ?? 0;
                            const subtotal = Math.round(total / 1.18);
                            return (
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-3 text-[11px]">
                                  <div>
                                    <p className="font-medium text-foreground">{pkg?.name ?? "Job package"}</p>
                                    <p className="text-muted-foreground">
                                      {pkg?.jobCredits ?? 0} job credit{pkg?.jobCredits === 1 ? "" : "s"} · {pkg?.cvDownloads ?? 0} CV
                                      downloads · {pkg?.validityDays ?? 0} days
                                    </p>
                                  </div>
                                  <span className="tnum shrink-0 font-medium">{money(subtotal, store.country)}</span>
                                </div>
                                <div className="flex justify-between text-[11px] text-muted-foreground">
                                  <span>VAT (18%)</span>
                                  <span className="tnum">{money(total - subtotal, store.country)}</span>
                                </div>
                                <div className="flex items-center justify-between border-t border-border pt-2">
                                  <span className="text-[12px] font-semibold">Total due today</span>
                                  <span className="tnum text-[15px] font-semibold tracking-[-0.02em]">
                                    {money(total, store.country)}
                                  </span>
                                </div>
                              </div>
                            );
                          })()}
                          <div className="mt-3 border-t border-border pt-3">
                            <Field label="Payment method" required>
                              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                                <option>Visa •••• 4242</option>
                                <option>Mastercard •••• 8811</option>
                                <option>Bank transfer</option>
                              </Select>
                            </Field>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3.5">
                          <p className="text-[11px] leading-relaxed text-muted-foreground">
                            This vacancy will be published using one job credit. A zero-value invoice is still generated for your
                            records.
                          </p>
                          <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-[12px]
                          font-semibold">
                            <span>Total due today</span>
                            <span className="tnum">{money(0, store.country)}</span>
                          </div>
                        </div>
                      )}
                      <p className="flex items-center gap-1 border-t border-border bg-muted/20 px-3.5 py-2 text-[10px] text-muted-foreground">
                        <CreditCard className="h-2.5 w-2.5" /> Simulated checkout. No real card details are stored.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button className="h-10 w-full" disabled={publishing} onClick={() => publish("success")}>
                        {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
                        {publishing
                          ? "Processing payment…"
                          : useCredit
                            ? "Publish with credit"
                            : `Pay ${money(store.packages.find((p) => p.id === packageId)?.price ?? 0, store.country)} & publish`}
                      </Button>
                      <Button variant="ghost" size="sm" disabled={publishing} onClick={() => publish("failed")}>
                        Simulate failed payment
                      </Button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      Successful payment publishes immediately — there is no admin approval step. A technical publishing failure would
                      show an error and alert support without asking you to pay again.
                    </p>
                  </>
                )}
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div>
                {step > 0 && (
                  <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))}>
                    Back
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {!editOnly && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      saveDraft(undefined);
                      router.push("/employer/jobs");
                    }}
                  >
                    Save & exit
                  </Button>
                )}
                {step < 3 && !editOnly && (
                  <Button onClick={continueStep}>
                    Continue <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
                {step === 3 && editOnly && (
                  <Button onClick={saveLiveChanges}>
                    <Save className="h-3.5 w-3.5" /> Save live changes
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <aside className="space-y-3 xl:sticky xl:top-[4.5rem]">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/20 px-3.5 py-2.5">
              <p className="micro-label flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-accent" /> Live vacancy preview
              </p>
              <Badge tone={draftPreview.publicationState === "Live" ? "success" : "muted"} dot>
                {draftPreview.publicationState === "Live" ? "Live" : "Draft"}
              </Badge>
            </div>
            <div className="bg-muted/20 p-3">
              <JobCard job={{ ...draftPreview, title: draftPreview.title || "Untitled vacancy" }} compact />
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] text-muted-foreground">
                <span className="truncate">Function: {form.jobFunction}</span>
                <span className="truncate">Industry: {form.industry}</span>
                <span className="truncate">Location: {form.islandWide ? "Island Wide" : form.city}</span>
                <span className="truncate">
                  {form.workArrangement} · {form.employmentType}
                </span>
                <span>{form.requiredSkills.length} required skills</span>
                <span>{form.questions.length} screening questions</span>
              </div>
            </div>
            <p className="border-t border-border px-3.5 py-2 text-[10px] leading-relaxed text-muted-foreground">
              This is exactly how candidates will see the advert. It updates as you type.
            </p>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Posting checklist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {[
                { label: "Role title and function", done: Boolean(form.title && form.jobFunction) },
                { label: "Location or Island Wide", done: form.islandWide || Boolean(form.city) },
                { label: "Salary range", done: form.salaryMin > 0 },
                { label: "Required skills", done: form.requiredSkills.length > 0 },
                { label: "Description", done: form.description.length > 30 },
                { label: "Application settings", done: form.applicationMode === "cv" || form.questions.length > 0 },
                { label: "Notification recipients", done: form.notificationRecipients.length > 0 },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5 text-[11px]">
                  {item.done ? <CheckCircle2 className="h-3 w-3 text-success" /> : <X className="h-3 w-3 text-muted-foreground" />}
                  <span className={item.done ? "text-muted-foreground" : "text-foreground"}>{item.label}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Company</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 items-center justify-center rounded text-[11px] font-bold text-white"
                  style={{ backgroundColor: company.logoColor }}
                >
                  {company.initials}
                </span>
                <span className="font-medium">{company.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Verification</span>
                {company.verified ? <Badge tone="info">Verified</Badge> : <Badge tone="warning">{company.verificationStatus}</Badge>}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Verification never blocks a paid posting. The badge appears once company details are reviewed.
              </p>
              <Link href="/employer/company" className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                <Building2 className="h-3 w-3" /> Company profile
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-muted/30">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                <Info className="h-3 w-3" /> After publishing
              </p>
              Candidates can find the job immediately. Applications arrive with explainable matching, and first CV views or downloads
              notify the candidate once.
            </CardContent>
          </Card>

          <Progress value={((step + 1) / 4) * 100} />
          <p className="text-center text-[11px] text-muted-foreground">
            Step {step + 1} of 4 · required fields marked *
          </p>
        </aside>
      </div>
    </div>
  );
}

function ChipEditor({
  label,
  values,
  onChange,
  required,
  hint,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  required?: boolean;
  hint?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = React.useState("");
  const add = () => {
    const value = draft.trim();
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft("");
  };
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1 text-xs font-medium">
        {label}
        {required && <span className="text-destructive">*</span>}
        {!required && <span className="text-[11px] font-normal text-muted-foreground">(optional)</span>}
      </p>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px]">
              {v}
              <button onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder ?? "Type and press Enter"}
          className="h-8 text-xs"
        />
        <Button variant="outline" size="sm" onClick={add}>
          <Plus className="h-3 w-3" /> Add
        </Button>
      </div>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
