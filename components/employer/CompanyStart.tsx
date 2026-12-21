"use client";

import Link from "next/link";
import * as React from "react";
import { Building2 } from "lucide-react";
import { ApiError, setRealm } from "@/lib/api";
import { errorText } from "@/lib/candidate";
import { createCompany, quickPostCode, quickPostVerify } from "@/lib/employer";
import { useReference } from "@/lib/public";
import { useAuthStore } from "@/store/useAuthStore";
import { Turnstile } from "@/components/shared/AuthPage";
import { Alert, Button, Card, Field, Input, Select, buttonClass } from "@/components/shared/ui";

const SIZES: [string, string][] = [
  ["SIZE_1_10", "1 to 10 people"],
  ["SIZE_11_50", "11 to 50"],
  ["SIZE_51_200", "51 to 200"],
  ["SIZE_201_500", "201 to 500"],
  ["SIZE_501_1000", "501 to 1000"],
  ["SIZE_1001_PLUS", "More than 1000"],
];

/** A signed-in client with no company yet: one short form (POST /companies). */
export function CompanySetup() {
  const ref = useReference();
  const [name, setName] = React.useState("");
  const [industryId, setIndustryId] = React.useState("");
  const [size, setSize] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await createCompany({ name: name.trim(), countryCode: "LK", ...(industryId ? { industryId } : {}), ...(size ? { size } : {}) });
      await useAuthStore.getState().load(); // /auth/me now lists the company
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 py-12">
      <Card className="mx-auto max-w-lg space-y-3 p-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-info-soft text-info">
            <Building2 className="h-5 w-5" />
          </div>
          <h1 className="text-base font-semibold">Set up your company</h1>
          <p className="mt-1 text-xs text-muted-foreground">One short step before you post your first job. You can add a logo and details later.</p>
        </div>
        {error && <Alert tone="destructive">{error}</Alert>}
        <Field label="Company name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={160} placeholder="Ceylon Logistics (Pvt) Ltd" />
        </Field>
        <Field label="Industry" optional>
          <Select value={industryId} onChange={(e) => setIndustryId(e.target.value)}>
            <option value="">Choose…</option>
            {(ref?.industries ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Company size" optional>
          <Select value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">Choose…</option>
            {SIZES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <p className="text-[11px] text-muted-foreground">Hiring country: Sri Lanka.</p>
        <Button className="w-full" disabled={busy || name.trim().length < 2} onClick={save}>
          {busy ? "Saving…" : "Create company"}
        </Button>
      </Card>
    </div>
  );
}

/** Post a job with no account: an email code, then the same wizard (POST /quick-post/code and /verify). */
export function QuickPost() {
  const [step, setStep] = React.useState<"contact" | "code">("contact");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [code, setCode] = React.useState("");
  const [captcha, setCaptcha] = React.useState("");
  const [agree, setAgree] = React.useState(false);
  const [widget, setWidget] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [existing, setExisting] = React.useState(false);

  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.code === "SIGN_IN_REQUIRED") setExisting(true);
    else setError(errorText(e));
  };

  const sendCode = async () => {
    setBusy(true);
    setError("");
    setExisting(false);
    try {
      await quickPostCode(email.trim(), captcha);
      setStep("code");
    } catch (e) {
      fail(e);
    } finally {
      setCaptcha(""); // a bot-check token works once
      setWidget((n) => n + 1);
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError("");
    setExisting(false);
    try {
      await quickPostVerify({ email: email.trim(), code, companyName: company.trim(), hiringCountry: "LK", acceptTerms: true, acceptPrivacy: true });
      setRealm("main"); // the cookie from /verify now gives a token, as after a normal sign-in
      await useAuthStore.getState().load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 py-12">
      <Card className="mx-auto max-w-lg space-y-3 p-6">
        <div className="text-center">
          <h1 className="text-base font-semibold">Quick post: no account needed</h1>
          <p className="mt-1 text-xs text-muted-foreground">Verify your email with a 6-digit code, then write your job. A light account is made for you.</p>
          <p className="mt-1 text-[11px] text-muted-foreground">New companies can post a limited number of jobs. A company email address lets you post more. Every job is checked before it goes live.</p>
        </div>
        {error && <Alert tone="destructive">{error}</Alert>}
        {existing && (
          <Alert tone="info" action={<Link href="/auth?intent=employer" className={buttonClass("primary", "sm")}>Sign in</Link>}>
            This email already has an account.
          </Alert>
        )}
        {step === "contact" ? (
          <>
            <Field label="Company name" required>
              <Input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={160} />
            </Field>
            <Field label="Work email" required hint="We send a 6-digit code to this address.">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <label className="flex items-start gap-2 text-xs">
              <input type="checkbox" className="mt-0.5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I accept the terms and the privacy notice.
            </label>
            <Turnstile key={widget} onToken={setCaptcha} />
            <Button className="w-full" disabled={busy || !captcha || !agree || company.trim().length < 2 || !email.includes("@")} onClick={sendCode}>
              {busy ? "Sending…" : "Send code"}
            </Button>
          </>
        ) : (
          <>
            <Field label="6-digit code" hint={`Sent to ${email}. It works for 5 minutes.`}>
              <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" />
            </Field>
            <Button className="w-full" disabled={busy || code.length !== 6} onClick={verify}>
              {busy ? "Checking…" : "Verify and start"}
            </Button>
            <button className="w-full text-[11px] text-muted-foreground hover:underline" onClick={() => setStep("contact")}>
              Change email
            </button>
          </>
        )}
        <p className="text-center text-[11px] text-muted-foreground">
          Already have an account? <Link href="/auth?intent=employer" className="text-primary hover:underline">Sign in</Link>
        </p>
      </Card>
    </div>
  );
}
