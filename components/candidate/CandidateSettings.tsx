"use client";

// The candidate's CV, phone, privacy and notification settings on the real backend (DEMO-06).
import * as React from "react";
import { BadgeCheck, Download, FileText, Mail, Trash2, Upload } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { formatDate } from "@/lib/utils";
import { Turnstile } from "@/components/shared/AuthPage";
import {
  deleteAccount,
  deleteCv,
  downloadCv,
  downloadMyData,
  errorText,
  getConsents,
  getNotificationPrefs,
  listCvs,
  makeMainCv,
  putNotificationPrefs,
  sendPhoneCode,
  sendPhoneCodeByEmail,
  setMarketing,
  uploadCv,
  useCall,
  verifyPhone,
  type Cv,
  type PrefItem,
} from "@/lib/candidate";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Modal, Toggle, useToast } from "@/components/shared/ui";

const MB = 1024 * 1024;

// ---------- CVs ----------
export function CvCard() {
  const { toast } = useToast();
  const cvs = useCall(listCvs);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");

  const run = async (key: string, job: () => Promise<unknown>, done?: string) => {
    setBusy(key);
    setError("");
    try {
      await job();
      if (done) toast(done, "success");
      await cvs.reload();
    } catch (e) {
      // the API words the size and type limits and the virus-scan result
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const list: Cv[] = cvs.data ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          CV files <Badge tone="muted">{list.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {cvs.error && <Alert tone="warning">Could not load your CVs. {cvs.error}</Alert>}
        {error && <Alert tone="destructive">{error}</Alert>}
        {list.map((cv) => (
          <div key={cv.id} className="rounded-md border border-border p-2">
            <div className="flex items-start gap-2">
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{cv.label || cv.file.originalName}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {cv.file.originalName} · {(cv.file.sizeBytes / MB).toFixed(1)} MB
                </p>
                <p className="text-[11px] text-muted-foreground">Uploaded {formatDate(cv.createdAt)}</p>
              </div>
              {cv.isMain && (
                <Badge tone="success">
                  <BadgeCheck className="mr-0.5 h-2.5 w-2.5" /> Default
                </Badge>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
              {!cv.isMain && (
                <button disabled={!!busy} onClick={() => run(`m${cv.id}`, () => makeMainCv(cv.id), "Default CV updated")} className="text-primary hover:underline">
                  Set default
                </button>
              )}
              <button disabled={!!busy} onClick={() => run(`d${cv.id}`, () => downloadCv(cv))} className="inline-flex items-center gap-1 text-primary hover:underline">
                <Download className="h-3 w-3" /> Download
              </button>
              <button
                disabled={!!busy}
                onClick={() => {
                  if (window.confirm("Delete this CV? This cannot be undone.")) void run(`x${cv.id}`, () => deleteCv(cv.id), "CV deleted");
                }}
                className="inline-flex items-center gap-1 text-destructive hover:underline"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            </div>
          </div>
        ))}
        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-2 text-xs font-medium text-primary hover:bg-muted/40">
          <Upload className="h-3 w-3" /> {busy === "up" ? "Uploading and scanning…" : "Upload CV"}
          <input
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            disabled={!!busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void run("up", () => uploadCv(file), "CV uploaded and scanned. It is clean.");
            }}
          />
        </label>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          PDF or Word (.docx). Every upload is virus-scanned before it is stored; an infected or unsupported file is refused with a reason.
          Replacing a CV never changes past applications.
        </p>
      </CardContent>
    </Card>
  );
}

// ---------- phone ----------
export function PhoneCard() {
  const user = useAuthStore((s) => s.user);
  const [phone, setPhone] = React.useState(user?.phone ?? "");
  const [code, setCode] = React.useState("");
  const [step, setStep] = React.useState<"number" | "code">("number");
  const [backup, setBackup] = React.useState<"email" | "none" | null>(null);
  const [verified, setVerified] = React.useState<boolean | null>(null);
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  // after 2 codes in an hour the API wants a bot-check token; a token works once, so the widget is redrawn (key) after each try
  const [needCaptcha, setNeedCaptcha] = React.useState(false);
  const [captcha, setCaptcha] = React.useState("");
  const [widget, setWidget] = React.useState(0);

  const wrap = async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await job();
    } catch (e) {
      if (/CAPTCHA/i.test(errorText(e))) {
        setNeedCaptcha(true);
        setError("Please complete the bot check, then press Send code again.");
      } else setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Phone {verified && <Badge tone="success"><BadgeCheck className="mr-0.5 h-2.5 w-2.5" /> Verified</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {error && <Alert tone="destructive">{error}</Alert>}
        {note && <Alert tone="info">{note}</Alert>}
        {step === "number" ? (
          <>
            <Field label="Verify your mobile number" hint="International format, for example +94771234567. We send a 6-digit code by WhatsApp.">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+94771234567" inputMode="tel" />
            </Field>
            {needCaptcha && <Turnstile key={widget} onToken={setCaptcha} />}
            <Button
              size="sm"
              disabled={busy || phone.trim().length < 8 || (needCaptcha && !captcha)}
              onClick={() =>
                wrap(async () => {
                  const token = captcha || undefined;
                  setCaptcha("");
                  setWidget((n) => n + 1);
                  const r = await sendPhoneCode(phone.trim(), token);
                  if (!r.sent) throw new Error("We could not send the code. Please try again later.");
                  setBackup(r.backup);
                  setNote(r.backup === "email" ? "If WhatsApp does not deliver within a minute, the same code goes to your account email." : "");
                  setStep("code");
                })
              }
            >
              {busy ? "Sending…" : "Send code"}
            </Button>
          </>
        ) : (
          <>
            <Field label="6-digit code" hint="The code works for 5 minutes.">
              <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="123456" />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                disabled={busy || code.length !== 6}
                onClick={() =>
                  wrap(async () => {
                    const r = await verifyPhone(phone.trim(), code);
                    setVerified(r.phoneVerified);
                    if (r.phoneVerified) {
                      setNote("");
                      setStep("number");
                      setCode("");
                    } else {
                      // the code came by email: it proves the email, not the phone
                      setNote("That code was sent to your email, so your phone is not verified yet. Request a new WhatsApp code to verify it.");
                    }
                  })
                }
              >
                Verify
              </Button>
              {backup === "email" && (
                <button
                  disabled={busy}
                  className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                  onClick={() =>
                    wrap(async () => {
                      await sendPhoneCodeByEmail(phone.trim());
                      setNote("The same code was sent to your account email.");
                    })
                  }
                >
                  <Mail className="h-3 w-3" /> Send it by email instead
                </button>
              )}
              <button className="text-[11px] text-muted-foreground hover:underline" onClick={() => setStep("number")}>
                Change number
              </button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---------- notification preferences ----------
const GROUPS: Record<string, string> = {
  applications: "Applications",
  jobs: "Jobs for you",
  job_alerts: "Job alerts",
  payments: "Payments",
  availability: "Availability checks",
  account: "Account",
};
const CHANNELS: Record<string, string> = { PUSH: "App / push", EMAIL: "Email", WHATSAPP: "WhatsApp", SMS: "SMS" };

export function NotificationPrefs() {
  const { toast } = useToast();
  const prefs = useCall(getNotificationPrefs);
  const [error, setError] = React.useState("");

  const change = async (item: PrefItem, patch: Partial<PrefItem>) => {
    setError("");
    try {
      const next = await putNotificationPrefs([{ ...item, ...patch }]);
      prefs.setData(next);
      toast("Notification settings saved.", "success");
    } catch (e) {
      setError(errorText(e));
    }
  };

  const items = prefs.data?.items ?? [];
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {prefs.error && <Alert tone="warning">Could not load your settings. {prefs.error}</Alert>}
        {error && <Alert tone="destructive">{error}</Alert>}
        {prefs.loading && !prefs.data && <p className="text-xs text-muted-foreground">Loading…</p>}
        {groups.map((g) => (
          <div key={g} className="space-y-2">
            <p className="text-xs font-semibold">{GROUPS[g] ?? g}</p>
            {items
              .filter((i) => i.group === g)
              .map((i) => (
                <div key={i.channel} className="flex items-center justify-between gap-3">
                  <Toggle
                    checked={i.enabled}
                    onChange={(v) => change(i, { enabled: v })}
                    label={CHANNELS[i.channel] ?? i.channel}
                    description={i.channel === "WHATSAPP" || i.channel === "SMS" ? "Off until you turn it on" : undefined}
                  />
                  {i.enabled && i.frequency && (
                    <select
                      aria-label={`${GROUPS[g] ?? g} ${CHANNELS[i.channel] ?? i.channel} frequency`}
                      value={i.frequency}
                      onChange={(e) => change(i, { frequency: e.target.value })}
                      className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                    >
                      <option value="INSTANT">Instantly</option>
                      <option value="DAILY">Next 8 am</option>
                    </select>
                  )}
                </div>
              ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

// ---------- privacy ----------
export function PrivacyCard() {
  const { toast } = useToast();
  const signOut = useAuthStore((s) => s.signOut);
  const consents = useCall(getConsents);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");

  const marketing = consents.data?.find((c) => c.type === "MARKETING")?.granted ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Privacy</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <Alert tone="destructive">{error}</Alert>}
        <Toggle
          checked={marketing}
          disabled={!consents.data}
          onChange={async (v) => {
            setError("");
            try {
              await setMarketing(v);
              await consents.reload();
              toast(v ? "You will get news and offers." : "Marketing emails are off.", "info");
            } catch (e) {
              setError(errorText(e));
            }
          }}
          label="News and offers"
          description="Marketing emails. Job and application notices are not affected."
        />
        <div className="border-t border-border/70 pt-3">
          <p className="text-xs font-semibold">Download my data</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Everything we hold about you as a file. The link works for 5 minutes. Up to 3 a day.</p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await downloadMyData();
                toast("Your data file was downloaded.", "success");
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Download className="h-3.5 w-3.5" /> {busy ? "Preparing…" : "Download my data"}
          </Button>
        </div>
        <div className="border-t border-border/70 pt-3">
          <p className="text-xs font-semibold text-destructive">Delete my account</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Your profile is hidden at once and you are signed out everywhere. Your data is erased for good after 30 days.
          </p>
          <Button size="sm" variant="destructive" className="mt-2" onClick={() => setConfirmOpen(true)}>
            Delete my account
          </Button>
        </div>
      </CardContent>
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete your account?"
        description="You will not be able to sign in again."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={typed !== "DELETE" || busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await deleteAccount();
                  await signOut().catch(() => undefined);
                  window.alert("Your account is deleted and you are signed out. Your data is erased for good after 30 days.");
                  window.location.href = "/";
                } catch (e) {
                  setError(errorText(e));
                  setConfirmOpen(false);
                  setBusy(false);
                }
              }}
            >
              Delete for good
            </Button>
          </>
        }
      >
        <Field label='Type "DELETE" to confirm'>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" autoComplete="off" />
        </Field>
      </Modal>
    </Card>
  );
}
