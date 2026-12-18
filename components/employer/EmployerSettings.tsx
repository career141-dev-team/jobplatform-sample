"use client";

import * as React from "react";
import { Check, KeyRound, Mail, Plus, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { DeviceSessions } from "@/components/shared/DeviceSessions";
import type { Company, TeamMember } from "@/types";
import { formatDate } from "@/lib/utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Field,
  Input,
  Modal,
  Select,
  Tabs,
  Toggle,
  useToast,
} from "@/components/shared/ui";

const PERMISSION_LABELS: { key: keyof TeamMember["permissions"]; label: string; hint: string }[] = [
  { key: "postJobs", label: "Post jobs", hint: "Create, edit and publish vacancies" },
  { key: "viewCVs", label: "View CVs", hint: "Read submitted CVs and profiles" },
  { key: "downloadCVs", label: "Download CVs", hint: "Consume CV download credits" },
  { key: "message", label: "Message candidates", hint: "Send application-linked messages" },
  { key: "manageBilling", label: "Manage billing", hint: "Buy packages and view invoices" },
];

export function EmployerSettings({ company, memberId }: { company: Company; memberId?: string }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const [tab, setTab] = React.useState("team");
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [removeId, setRemoveId] = React.useState<string | null>(null);
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [invite, setInvite] = React.useState({
    name: "",
    email: "",
    role: "Recruiter" as TeamMember["role"],
    permissions: { postJobs: false, viewCVs: true, downloadCVs: true, message: true, manageBilling: false },
  });
  const [emailNotifications, setEmailNotifications] = React.useState(true);
  const [weeklyDigest, setWeeklyDigest] = React.useState(true);

  const acting = company.team.find((m) => m.id === memberId) ?? company.team[0];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Settings</h1>
        <p className="text-xs text-muted-foreground">
          Team access, permissions and account security. One person can do everything in a small company.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: "team", label: "Team & permissions", count: company.team.length },
          { id: "notifications", label: "Notifications" },
          { id: "security", label: "Security" },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "team" && (
        <div className="space-y-3">
          <Card className="border-primary/25 bg-primary-soft/20">
            <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <div className="flex-1 text-xs leading-relaxed">
                <span className="font-semibold">Permission simulator.</span>{" "}
                <span className="text-muted-foreground">
                  Switch the acting team member to experience the workspace as they would. Buttons outside their permissions are
                  disabled.
                </span>
              </div>
              <Select
                value={acting?.id ?? ""}
                onChange={(e) => {
                  store.setSession({ ...store.session, employerMemberId: e.target.value });
                  toast(`Now acting as ${company.team.find((m) => m.id === e.target.value)?.name}`, "info");
                }}
                className="sm:w-[240px]"
                aria-label="Acting team member"
              >
                {company.team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.role}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Team members</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setInviteOpen(true)}>
                <UserPlus className="h-3.5 w-3.5" /> Invite colleague
              </Button>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[11px] tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Member</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    {PERMISSION_LABELS.map((p) => (
                      <th key={p.key} className="px-2 py-2 text-center font-medium" title={p.hint}>
                        {p.label}
                      </th>
                    ))}
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {company.team.map((member) => (
                    <tr key={member.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2">
                        <p className="font-medium">{member.name}</p>
                        <p className="text-[11px] text-muted-foreground">{member.email}</p>
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={member.role === "Owner" ? "primary" : "muted"}>{member.role}</Badge>
                      </td>
                      {PERMISSION_LABELS.map((p) => (
                        <td key={p.key} className="px-2 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={member.permissions[p.key]}
                            disabled={member.role === "Owner"}
                            onChange={(e) => {
                              store.updateTeamPermissions(company.id, member.id, { [p.key]: e.target.checked });
                              toast(`${p.label} ${e.target.checked ? "granted to" : "removed from"} ${member.name}`, "info");
                            }}
                            className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                            aria-label={`${p.label} for ${member.name}`}
                          />
                        </td>
                      ))}
                      <td className="px-3 py-2 text-right">
                        {member.role !== "Owner" && (
                          <button onClick={() => setRemoveId(member.id)} aria-label={`Remove ${member.name}`}>
                            <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
              The account owner always retains all permissions. Invited colleagues join this company account only.
            </div>
          </Card>

          <Alert tone="info" title="Why these permissions matter">
            Company separation keeps jobs, applications, messages and invoices private. Support staff cannot browse CVs or
            conversations by default, and each permission here is enforced in the workspace.
          </Alert>
        </div>
      )}

      {tab === "notifications" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Application notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Toggle
                checked={emailNotifications}
                onChange={(v) => {
                  setEmailNotifications(v);
                  toast(`Email alerts ${v ? "enabled" : "disabled"}`, "info");
                }}
                label="Email me new applications"
                description="Sent to notification recipients on each vacancy."
              />
              <Toggle
                checked={weeklyDigest}
                onChange={(v) => {
                  setWeeklyDigest(v);
                  toast(`Weekly digest ${v ? "enabled" : "disabled"}`, "info");
                }}
                label="Weekly hiring digest"
                description="Views, applications and CV activity every Monday."
              />
              <div className="rounded-md border border-border p-2.5">
                <p className="mb-1 text-xs font-semibold">Vacancy notification recipients</p>
                {[...new Set(store.jobs.filter((j) => j.companyId === company.id).flatMap((j) => j.notificationRecipients))].map((r) => (
                  <p key={r} className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Mail className="h-2.5 w-2.5" /> {r}
                  </p>
                ))}
                <p className="mt-1 text-[11px] text-muted-foreground">Set per vacancy in the application settings step.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Account owner</span><span>{company.team[0]?.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Work email</span><span>{company.workEmail}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Hiring country</span><span>{company.hiringCountry}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Client approval (Phase 2)</span><span>{company.phase2ClientApproval ? "Enabled" : "Off"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Created</span><span>{formatDate(company.createdAt)}</span></div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "security" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Password & access</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Password resets are available from the sign-in screen. Team invitations expire after 7 days.
              </p>
              <Button variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
                <KeyRound className="h-3.5 w-3.5" /> Change password
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toast("All other sessions signed out (simulated).", "info")}
              >
                Sign out other sessions
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Sensitive actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-1.5">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-success" />
                Closing a vacancy, removing a team member and changing billing permissions require confirmation and are written to the
                audit log.
              </p>
              <p>Candidate CV views and downloads are tracked and notified once, with the acting recruiter recorded.</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a colleague"
        description="They join this company account with the permissions you choose."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                const result = store.inviteTeamMember(company.id, invite);
                toast(result.message, result.ok ? "success" : "error");
                if (result.ok) {
                  setInviteOpen(false);
                  setInvite({ ...invite, name: "", email: "" });
                }
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Send invitation
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
            </Field>
            <Field label="Work email" required>
              <Input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
            </Field>
          </div>
          <Field label="Role" required>
            <Select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as TeamMember["role"] })}>
              {["Admin", "Recruiter", "Coordinator"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <div className="rounded-md border border-border p-2.5">
            <p className="mb-1.5 text-xs font-semibold">Permissions</p>
            {PERMISSION_LABELS.map((p) => (
              <label key={p.key} className="flex items-center justify-between gap-2 border-b border-border/60 py-1 text-[11px] last:border-0">
                <span>
                  {p.label}
                  <span className="block text-[11px] text-muted-foreground">{p.hint}</span>
                </span>
                <input
                  type="checkbox"
                  checked={invite.permissions[p.key]}
                  onChange={(e) => setInvite({ ...invite, permissions: { ...invite.permissions, [p.key]: e.target.checked } })}
                  className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
                />
              </label>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeId)}
        onClose={() => setRemoveId(null)}
        onConfirm={() => {
          if (!removeId) return;
          const result = store.removeTeamMember(company.id, removeId);
          toast(result.message, result.ok ? "success" : "error");
        }}
        title="Remove this team member?"
        description="They lose access to jobs, CVs, messages and billing immediately."
        confirmLabel="Remove access"
        destructive
      />

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change password"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPasswordOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (password.length < 8) {
                  toast("Use at least 8 characters.", "error");
                  return;
                }
                setPassword("");
                setPasswordOpen(false);
                toast("Password updated (simulated).", "success");
              }}
            >
              Update password
            </Button>
          </>
        }
      >
        <Field label="New password" required hint="Minimum 8 characters.">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
      </Modal>
      <DeviceSessions />
    </div>
  );
}
