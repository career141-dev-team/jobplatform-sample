"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { CountryCode } from "@/types";
import { COUNTRIES } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Modal,
  Select,
  Tabs,
  buttonClass,
  useToast,
} from "@/components/shared/ui";

type Mode = "signin" | "signup" | "admin";

export function AuthPage() {
  const params = useSearchParams();
  const router = useRouter();
  const store = usePlatformStore();
  const { toast } = useToast();
  const intent = params.get("intent");
  const next = params.get("next");
  const [mode, setMode] = React.useState<Mode>(intent === "admin" ? "admin" : "signin");
  const [role, setRole] = React.useState<"candidate" | "employer">(intent === "employer" ? "employer" : "candidate");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [name, setName] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [country, setCountry] = React.useState<CountryCode>("LK");
  const [city, setCity] = React.useState("Colombo");
  const [error, setError] = React.useState("");
  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [forgotEmail, setForgotEmail] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [adminStage, setAdminStage] = React.useState(1);
  const [adminCode, setAdminCode] = React.useState("");

  React.useEffect(() => {
    if (intent === "employer") {
      setRole("employer");
      setMode("signin");
    }
    if (intent === "candidate" && params.get("signup") === "1") setMode("signup");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent]);

  const destination = (r: "candidate" | "employer" | "admin") =>
    next ?? (r === "candidate" ? "/candidate" : r === "employer" ? "/employer" : "/admin");

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (role === "candidate") {
      const candidate = store.candidates.find((c) => c.email.toLowerCase() === email.trim().toLowerCase());
      if (!candidate) {
        setError("No candidate account matches that email. Create an account or use a demo account below.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      store.signInCandidate(candidate.id);
      toast(`Welcome back, ${candidate.name.split(" ")[0]}.`, "success");
      router.push(destination("candidate"));
      return;
    }
    const employer = store.companies.find((c) => c.workEmail.toLowerCase() === email.trim().toLowerCase());
    if (!employer) {
      setError("No employer account matches that work email. Try a demo company below.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    store.signInEmployer(employer.id);
    toast(`Signed in to ${employer.name}.`, "success");
    router.push(destination("employer"));
  };

  const signUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (role === "candidate") {
      const result = store.signupCandidate({ name, email, password, city });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast("Account created. A verification email was sent (simulated).", "success");
      router.push(destination("candidate"));
      return;
    }
    const result = store.signupEmployer({
      contactName: name,
      company,
      workEmail: email,
      password,
      hiringCountry: country,
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    toast("Company account created. Verification email sent (simulated).", "success");
    router.push(destination("employer"));
  };

  const adminStepOne = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const result = store.adminStepOne(email, password);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setAdminStage(2);
    setNotice(result.message);
  };

  const adminStepTwo = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const result = store.adminStepTwo(adminCode);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    toast("Two-step verification complete.", "success");
    router.push(destination("admin"));
  };

  const demoCandidate = (id: string) => {
    store.signInCandidate(id);
    toast("Signed in with a demo candidate account.", "success");
    router.push(destination("candidate"));
  };
  const demoEmployer = (id: string) => {
    store.signInEmployer(id);
    toast("Signed in with a demo employer account.", "success");
    router.push(destination("employer"));
  };

  return (
    <div className="grid min-h-[calc(100vh-7rem)] lg:grid-cols-[1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.18),transparent_45%)]" />
        <div className="relative flex h-full flex-col">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-white/15 text-[11px]">C141</span>
            Career141
          </Link>
          <div className="my-auto max-w-md">
            <p className="text-xs font-semibold tracking-normal opacity-70">One account, three panels</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight">
              Hiring and job seeking, with the reasoning shown.
            </h1>
            <p className="mt-3 text-sm leading-relaxed opacity-80">
              Candidates see how they match. Employers see evidence per requirement. Admins see the queues, payments and audit trail.
            </p>
            <div className="mt-6 space-y-3">
              {[
                { icon: Sparkles, title: "Explainable matching", body: "Meets, relevant evidence, unknown or below requirement." },
                { icon: BadgeCheck, title: "Immediate publishing", body: "Successful payment makes the job live. No approval queue." },
                { icon: ShieldCheck, title: "Separate states", body: "Payment state and publication state never conflate." },
              ].map((item) => (
                <div key={item.title} className="flex gap-2.5 rounded-md border border-white/15 bg-white/5 p-3">
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 opacity-90" />
                  <div>
                    <p className="text-xs font-semibold">{item.title}</p>
                    <p className="text-xs leading-relaxed opacity-75">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] opacity-60">Prototype · local seeded data · no real payments are processed.</p>
        </div>
      </div>

      <div className="flex items-start justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-[430px]">
          <div className="mb-4 flex items-center justify-between">
            <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
              ← Back to job board
            </Link>
            <Badge tone="muted">Local demo</Badge>
          </div>

          <Card className="p-5">
            <Tabs
              tabs={[
                { id: "signin", label: "Sign in" },
                { id: "signup", label: "Create account" },
                { id: "admin", label: "Staff access" },
              ]}
              value={mode}
              onChange={(v) => {
                setMode(v as Mode);
                setError("");
                setNotice("");
                setAdminStage(1);
              }}
              className="mb-4"
            />

            {(mode === "signin" || mode === "signup") && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                {(["candidate", "employer"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setRole(r);
                      setError("");
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium capitalize transition ${
                      role === r ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                    }`}
                  >
                    {r === "candidate" ? <UserRound className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                    {r}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div className="mb-3">
                <Alert tone="destructive">{error}</Alert>
              </div>
            )}

            {mode === "signin" && (
              <form onSubmit={signIn} className="space-y-3">
                <Field label={role === "candidate" ? "Email" : "Work email"} required>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={role === "candidate" ? "you@example.lk" : "you@company.lk"}
                      className="pl-8"
                      required
                    />
                  </div>
                </Field>
                <Field label="Password" required>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="pl-8 pr-8"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </Field>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    Demo: any password of 6+ characters works for seeded accounts.
                  </span>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-[11px] font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <Button type="submit" className="w-full">
                  Sign in <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <div className="rounded-md border border-border bg-muted/30 p-2.5">
                  <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground">Demo accounts</p>
                  <div className="flex flex-wrap gap-1.5">
                    {role === "candidate"
                      ? [
                          { id: "cand-kasun", label: "Kasun · Procurement" },
                          { id: "cand-nethmi", label: "Nethmi · Developer" },
                          { id: "cand-ravindu", label: "Ravindu · Technician" },
                        ].map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => demoCandidate(c.id)}
                            className="rounded border border-border bg-card px-1.5 py-1 text-[11px] hover:border-primary/40"
                          >
                            {c.label}
                          </button>
                        ))
                      : [
                          { id: "ceylon-logistics", label: "Ceylon Logistics" },
                          { id: "nexgen-fintech", label: "NexGen FinTech" },
                          { id: "apex-holdings", label: "Apex (unverified)" },
                        ].map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => demoEmployer(c.id)}
                            className="rounded border border-border bg-card px-1.5 py-1 text-[11px] hover:border-primary/40"
                          >
                            {c.label}
                          </button>
                        ))}
                  </div>
                </div>
              </form>
            )}

            {mode === "signup" && (
              <form onSubmit={signUp} className="space-y-3">
                <Field label={role === "candidate" ? "Full name" : "Contact name"} required>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
                </Field>
                {role === "employer" && (
                  <Field label="Company name" required>
                    <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Registered company name" required />
                  </Field>
                )}
                <Field
                  label={role === "candidate" ? "Email" : "Work email"}
                  required
                  hint={role === "employer" ? "Colleagues invited later join this company account." : "A verification email is sent (simulated)."}
                >
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.lk" required />
                </Field>
                {role === "candidate" ? (
                  <Field label="City" optional>
                    <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Colombo" />
                  </Field>
                ) : (
                  <Field label="Hiring country" required>
                    <Select value={country} onChange={(e) => setCountry(e.target.value as CountryCode)}>
                      {(Object.keys(COUNTRIES) as CountryCode[]).map((code) => (
                        <option key={code} value={code}>
                          {COUNTRIES[code].flag} {COUNTRIES[code].label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
                <Field label="Password" required hint="Minimum 6 characters.">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Choose a password"
                  />
                </Field>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {role === "candidate"
                    ? "You can upload a CV now or later and continue to jobs without completing every profile section."
                    : "After signup, add company details and create your first vacancy. Payment publishes immediately."}
                </p>
                <Button type="submit" className="w-full">
                  Create {role} account
                </Button>
              </form>
            )}

            {mode === "admin" && (
              <div className="space-y-3">
                <Alert tone="warning" title="Staff accounts only">
                  Admin accounts are created by an authorised administrator. There is no public admin signup, and a second
                  verification step is always required.
                </Alert>
                {adminStage === 1 ? (
                  <form onSubmit={adminStepOne} className="space-y-3">
                    <Field label="Staff email" required>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nadeesha@career141.lk"
                        required
                      />
                    </Field>
                    <Field label="Password" required>
                      <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </Field>
                    <p className="text-[11px] text-muted-foreground">
                      Demo staff: nadeesha@career141.lk · any 6+ character password.
                    </p>
                    <Button type="submit" className="w-full">
                      Continue to verification
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={adminStepTwo} className="space-y-3">
                    {notice && <Alert tone="info">{notice}</Alert>}
                    <Field label="6-digit verification code" required hint="Demo code: 141141">
                      <div className="relative">
                        <KeyRound className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={adminCode}
                          onChange={(e) => setAdminCode(e.target.value)}
                          placeholder="141141"
                          className="pl-8 tracking-[0.3em]"
                          maxLength={6}
                          required
                        />
                      </div>
                    </Field>
                    <Button type="submit" className="w-full">
                      Verify and open admin panel
                    </Button>
                    <button
                      type="button"
                      onClick={() => setAdminStage(1)}
                      className="w-full text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      ← Use a different staff account
                    </button>
                  </form>
                )}
              </div>
            )}
          </Card>

          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            By continuing you agree to the demo terms. Candidate browsing stays available without an account.
          </p>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        description="We will send a secure reset link to your account email."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!forgotEmail.includes("@")) {
                  toast("Enter a valid email address.", "error");
                  return;
                }
                setForgotOpen(false);
                setForgotEmail("");
                toast("Password reset link sent (simulated).", "success");
              }}
            >
              Send reset link
            </Button>
          </>
        }
      >
        <Field label="Account email" required>
          <Input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@example.lk" />
        </Field>
        <p className="mt-2 text-[11px] text-muted-foreground">Demo: no real email is sent. Use a seeded account to sign in.</p>
      </Modal>
    </div>
  );
}
