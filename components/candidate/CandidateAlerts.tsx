"use client";

import * as React from "react";
import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  Eye,
  FileText,
  MessageSquare,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { Candidate } from "@/types";
import { formatDateTime, timeAgo } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  Select,
  Tabs,
  Toggle,
  useToast,
} from "@/components/shared/ui";

export function CandidateAlerts({ candidate }: { candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("inbox");
  const [frequency, setFrequency] = React.useState<Candidate["alerts"]["frequency"]>(candidate.alerts.frequency);
  const [keywords, setKeywords] = React.useState(candidate.alerts.keywords);
  const [email, setEmail] = React.useState(candidate.alerts.email);
  const [inApp, setInApp] = React.useState(candidate.alerts.inApp);
  const [paused, setPaused] = React.useState(candidate.alerts.paused);

  const notifications = store.notifications
    .filter((n) => n.audience === "candidate" && n.recipientId === candidate.id)
    .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const unread = notifications.filter((n) => !n.read).length;

  const save = () => {
    store.updateAlerts(candidate.id, { frequency, keywords, email, inApp, paused });
    toast("Job alert preferences saved.", "success");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Alerts & resources</h1>
        <p className="text-xs text-muted-foreground">
          Job alert frequency, in-app notifications, CV guidance and your six-month profile review.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "inbox", label: "Notifications", count: unread },
          { id: "preferences", label: "Alert preferences" },
          { id: "resources", label: "Guidance" },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "inbox" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5" /> In-app notifications
              </CardTitle>
              <button
                onClick={() => {
                  store.markNotificationsRead("candidate", candidate.id);
                  toast("All notifications marked as read", "info");
                }}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                Mark all read
              </button>
            </CardHeader>
            <div className="divide-y divide-border">
              {notifications.map((n) => (
                <div key={n.id} className={`flex gap-2.5 px-4 py-3 ${!n.read ? "bg-primary-soft/20" : ""}`}>
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    {n.kind === "cv-view" ? (
                      <Eye className="h-3 w-3" />
                    ) : n.kind === "message" ? (
                      <MessageSquare className="h-3 w-3" />
                    ) : n.kind === "cv-download" ? (
                      <FileText className="h-3 w-3" />
                    ) : (
                      <Bell className="h-3 w-3" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-semibold">{n.title}</p>
                      {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(n.at)}</p>
                  </div>
                  {!n.read && (
                    <button
                      onClick={() => store.markNotificationRead(n.id)}
                      className="self-start text-[11px] text-primary hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
              {notifications.length === 0 && (
                <EmptyState icon={Bell} title="No notifications" description="Application updates and employer activity appear here." />
              )}
            </div>
          </Card>

          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle>What triggers a notification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  ["Application submitted", "Immediately after you submit"],
                  ["First recruiter CV view", "Once per application"],
                  ["First recruiter CV download", "Once per application"],
                  ["New employer message", "Each new message"],
                  ["Vacancy closed", "When the employer closes it"],
                ].map(([title, note]) => (
                  <div key={title} className="flex items-start gap-1.5 border-b border-border/60 pb-1.5 text-[11px] last:border-0">
                    <Check className="mt-0.5 h-2.5 w-2.5 shrink-0 text-success" />
                    <div>
                      <p className="font-medium">{title}</p>
                      <p className="text-muted-foreground">{note}</p>
                    </div>
                  </div>
                ))}
                <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
                  A view or download is recruiter activity, not a shortlisting decision. Automated processing, admin access and repeat
                  previews do not notify you.
                </p>
              </CardContent>
            </Card>
            <Card className={paused ? "border-warning/40" : ""}>
              <CardContent className="flex items-start gap-2">
                {paused ? <BellOff className="mt-0.5 h-4 w-4 text-warning" /> : <Bell className="mt-0.5 h-4 w-4 text-primary" />}
                <div>
                  <p className="text-xs font-semibold">{paused ? "Alerts paused" : "Alerts active"}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {paused
                      ? "You will still receive application-critical updates, but job alert emails are paused."
                      : `Job alerts are sent ${frequency.toLowerCase()} to ${candidate.email}.`}
                  </p>
                  <button
                    onClick={() => {
                      setPaused(!paused);
                      store.updateAlerts(candidate.id, { paused: !paused });
                      toast(paused ? "Alerts resumed" : "Alerts paused", "info");
                    }}
                    className="mt-1.5 text-[11px] font-medium text-primary hover:underline"
                  >
                    {paused ? "Resume alerts" : "Pause alerts"}
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "preferences" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader>
              <CardTitle>Job alert preferences</CardTitle>
              <p className="text-xs text-muted-foreground">Customise how often and where Career141 contacts you.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Frequency" required>
                  <Select value={frequency} onChange={(e) => setFrequency(e.target.value as Candidate["alerts"]["frequency"])}>
                    {["Daily", "Weekly", "Fortnightly", "Off"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Alert keywords" optional>
                  <Input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="procurement, SAP, Colombo" />
                </Field>
              </div>
              <div className="space-y-2 rounded-md border border-border p-3">
                <Toggle checked={email} onChange={setEmail} label="Email alerts" description={`Sent to ${candidate.email}`} />
                <Toggle checked={inApp} onChange={setInApp} label="In-app notifications" description="Shown in the header bell and Alerts screen." />
                <Toggle
                  checked={!paused}
                  onChange={(v) => setPaused(!v)}
                  label="Alerts active"
                  description="Turn off to pause all job alert emails without losing your preferences."
                />
              </div>
              <Button onClick={save}>
                <Save className="h-3.5 w-3.5" /> Save preferences
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle>Searchable profile visibility</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Toggle
                  checked={candidate.visibility === "Searchable"}
                  onChange={(v) => {
                    store.setCandidateVisibility(candidate.id, v ? "Searchable" : "Private");
                    toast(v ? "Profile is now searchable" : "Profile is now private", "info");
                  }}
                  label={candidate.visibility}
                  description="This is separate from applying. Employers you apply to always see that application."
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Profile review</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Last updated {timeAgo(candidate.profileUpdatedAt)}. Every six months Career141 invites you to review your profile.
                  Updating is optional and the reminder can be dismissed.
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {candidate.reminderDismissed ? "Reminder dismissed." : "Reminder currently visible on your overview."}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "resources" && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[
            {
              title: "Make your CV findable",
              desc: "Use the same terms employers search for: job titles, tools and certifications. Keep your most recent role first.",
              items: ["Lead with measurable outcomes", "Name systems you actually used", "Keep the file name professional"],
              icon: FileText,
            },
            {
              title: "Prepare for interviews",
              desc: "Review the requirement list and be ready to evidence each one with a concrete example.",
              items: ["Use situation–action–result", "Ask about the first 90 days", "Confirm salary and arrangement"],
              icon: Sparkles,
            },
            {
              title: "Understand your visibility",
              desc: "Searchable profiles help recruiters find you. Applying always shares your application with that employer.",
              items: ["Switch visibility any time", "Contact details stay controlled", "Snapshots never change"],
              icon: ShieldCheck,
            },
            {
              title: "Respond to messages",
              desc: "Recruiters often ask one clarifying question before shortlisting. A quick, specific reply helps.",
              items: ["Reply within two days", "Confirm notice period", "Ask what happens next"],
              icon: MessageSquare,
            },
            {
              title: "When a vacancy closes",
              desc: "A closure notice is not a rejection. The employer simply stopped accepting applications.",
              items: ["Read the closure timestamp", "Keep the application record", "Apply to similar live roles"],
              icon: Bell,
            },
            {
              title: "Review your data",
              desc: "If a recruiter mentions a detail that is out of date, update your profile before your next application.",
              items: ["Check contact details", "Confirm availability", "Refresh extracted CV data"],
              icon: BookOpen,
            },
          ].map((resource) => (
            <Card key={resource.title}>
              <CardContent>
                <resource.icon className="h-4 w-4 text-primary" />
                <p className="mt-2 text-xs font-semibold">{resource.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{resource.desc}</p>
                <ul className="mt-2 space-y-1">
                  {resource.items.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                      <Check className="mt-0.5 h-2.5 w-2.5 shrink-0 text-success" /> {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
