"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { ArrowRight, BadgeCheck, Building2, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import type { CountryCode } from "@/types";
import { COUNTRIES } from "@/lib/utils";
import { api, ApiError } from "@/lib/api";
import { startSignIn, type Area, type Idp } from "@/store/useAuthStore";
import { Alert, Badge, Button, Card, Field, Input, Select, Tabs } from "@/components/shared/ui";

type Mode = "signin" | "signup" | "admin";

// The reasons the backend puts in /sign-in?error=
const SIGN_IN_ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled.",
  expired: "The sign-in took too long. Please try again.",
  failed: "Sign-in failed. Please try again.",
  not_allowed: "This account cannot sign in here.",
  account_exists: "An account with this email already exists.",
  candidate_account: "This email belongs to a job seeker account.",
};

// Cloudflare's public always-pass test key. The demo server uses the matching test secret.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: { sitekey: string; callback: (t: string) => void }) => void };
  }
}

/** The bot check the sign-up endpoint requires. */
export function Turnstile({ onToken }: { onToken: (t: string) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const draw = () => {
      if (ref.current) window.turnstile?.render(ref.current, { sitekey: TURNSTILE_SITE_KEY, callback: onToken });
    };
    if (window.turnstile) {
      draw();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = draw;
    document.head.appendChild(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div ref={ref} />;
}

/** Google and LinkedIn: the same real sign-in as the button below, but straight to the provider. A new person gets an account at once. */
function SocialButtons({ area, next }: { area: Area; next?: string }) {
  const providers: { id: Idp; label: string }[] = [
    { id: "google", label: "Continue with Google" },
    { id: "linkedin", label: "Continue with LinkedIn" },
  ];
  return (
    <div className="mb-4 space-y-2">
      {providers.map((p) => (
        <Button key={p.id} variant="outline" className="w-full" onClick={() => startSignIn(area, next, p.id)}>
          {p.label}
        </Button>
      ))}
      <p className="text-center text-[11px] text-muted-foreground">By continuing you accept the Terms of Service and the Privacy Policy. New accounts confirm this once more after sign-in.</p>
      <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or with your email <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

export function AuthPage() {
  const params = useSearchParams();
  const intent = params.get("intent");
  const next = params.get("next") ?? undefined;
  const errorCode = params.get("error");
  const [mode, setMode] = React.useState<Mode>(intent === "admin" ? "admin" : "signin");
  const [role, setRole] = React.useState<"candidate" | "employer">(intent === "employer" ? "employer" : "candidate");
  const [name, setName] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [country, setCountry] = React.useState<CountryCode>("LK");
  const [agree, setAgree] = React.useState(false);
  const [marketing, setMarketing] = React.useState(false);
  const [captcha, setCaptcha] = React.useState("");
  const [step, setStep] = React.useState<"form" | "code" | "done">("form");
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState(errorCode ? (SIGN_IN_ERRORS[errorCode] ?? "Sign-in failed.") : "");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (intent === "employer") setRole("employer");
    if (intent === "candidate" && params.get("signup") === "1") setMode("signup");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent]);

  const area: Area = mode === "admin" ? "admin" : role;
  const run = async (fn: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const signUp = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const consent = { acceptTerms: true, acceptPrivacy: true, marketingOptIn: marketing, captchaToken: captcha };
      if (role === "candidate") await api("/auth/register/candidate", { method: "POST", body: { fullName: name, email, password, ...consent } });
      else
        await api("/auth/register/client", {
          method: "POST",
          body: { contactName: name, companyName: company, workEmail: email, password, hiringCountry: country, ...consent },
        });
      setStep("code");
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api("/auth/register/verify-email", { method: "POST", body: { email, code } });
      setStep("done");
    });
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
            <Badge tone="muted">Demo</Badge>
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
                setStep("form");
              }}
              className="mb-4"
            />

            {mode !== "admin" && (
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
                {(["candidate", "employer"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setRole(r);
                      setError("");
                      setStep("form");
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

            {mode !== "admin" && step === "form" && <SocialButtons area={area} next={next} />}

            {(mode === "signin" || mode === "admin") && (
              <div className="space-y-3">
                {mode === "admin" && (
                  <Alert tone="warning" title="Staff accounts only">
                    Admin accounts are created by an authorised administrator. A second verification step is always required.
                  </Alert>
                )}
                <p className="text-xs text-muted-foreground">You will sign in on the Career141 sign-in page and come back here.</p>
                <Button className="w-full" onClick={() => startSignIn(area, next)}>
                  Continue to sign in <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {mode === "signup" && step === "form" && (
              <form onSubmit={signUp} className="space-y-3">
                <Field label={role === "candidate" ? "Full name" : "Contact name"} required>
                  <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
                </Field>
                {role === "employer" && (
                  <Field label="Company name" required>
                    <Input value={company} onChange={(e) => setCompany(e.target.value)} required minLength={2} />
                  </Field>
                )}
                <Field label={role === "candidate" ? "Email" : "Work email"} required>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </Field>
                {role === "employer" && (
                  <Field label="Hiring country" required>
                    <Select value={country} onChange={(e) => setCountry(e.target.value as CountryCode)}>
                      {(Object.keys(COUNTRIES) as CountryCode[]).map((c) => (
                        <option key={c} value={c}>
                          {COUNTRIES[c].flag} {COUNTRIES[c].label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}
                <Field label="Password" required hint="At least 8 characters.">
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                </Field>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />I accept the Terms of Service and the Privacy Policy.
                </label>
                <label className="flex items-start gap-2 text-xs">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5" />
                  Send me news and offers (optional).
                </label>
                <Turnstile onToken={setCaptcha} />
                <Button type="submit" className="w-full" disabled={busy || !agree || !captcha}>
                  Create {role} account
                </Button>
              </form>
            )}

            {mode === "signup" && step === "code" && (
              <form onSubmit={verify} className="space-y-3">
                <Alert tone="info">We sent a 6-digit code to {email}. Enter it to verify your email.</Alert>
                <Field label="Verification code" required>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} className="tracking-[0.3em]" required />
                </Field>
                <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                  Verify email
                </Button>
                <button
                  type="button"
                  className="w-full text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={() => void run(() => api("/auth/register/resend-code", { method: "POST", body: { email } }))}
                >
                  Send a new code
                </button>
              </form>
            )}

            {mode === "signup" && step === "done" && (
              <div className="space-y-3">
                <Alert tone="success">Email verified. Sign in to continue.</Alert>
                <Button className="w-full" onClick={() => startSignIn(role, next)}>
                  Continue to sign in <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>

          <p className="mt-3 text-center text-[11px] text-muted-foreground">Candidate browsing stays available without an account.</p>
        </div>
      </div>
    </div>
  );
}
