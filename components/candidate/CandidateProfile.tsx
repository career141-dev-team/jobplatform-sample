"use client";

// The candidate's profile on the real backend (DEMO-06): read with GET /me/profile, save with PATCH and the item endpoints.
import * as React from "react";
import { Eye, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { DeviceSessions } from "@/components/shared/DeviceSessions";
import { CvCard, PhoneCard, PrivacyCard } from "@/components/candidate/CandidateSettings";
import { loadChildren, loadReference, useLoad, type Place } from "@/lib/public";
import {
  AVAILABILITY,
  addItem,
  editItem,
  errorText,
  getProfile,
  listEducationLevels,
  patchProfile,
  removeItem,
  searchSkills,
  setPreferences,
  setSkills,
  type Education,
  type Experience,
  type Profile,
  type Ref,
} from "@/lib/candidate";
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
  Progress,
  Select,
  Textarea,
  Toggle,
  useToast,
} from "@/components/shared/ui";

const MISSING: Record<string, string> = {
  details: "name, headline and summary",
  location: "location",
  experience: "work experience",
  education: "education",
  skills: "skills",
  preferences: "job preferences",
  availability: "availability and expected salary",
};
const EMPLOYMENT: [string, string][] = [
  ["FULL_TIME", "Full-time"],
  ["PART_TIME", "Part-time"],
  ["CONTRACT", "Contract"],
  ["INTERNSHIP", "Internship"],
  ["TEMPORARY", "Temporary"],
];
const WORKPLACE: [string, string][] = [
  ["ONSITE", "Onsite"],
  ["HYBRID", "Hybrid"],
  ["REMOTE", "Remote"],
];

export function CandidateProfile(_props: { candidate?: unknown }) {
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    getProfile().then(setProfile, (e) => setError(errorText(e)));
  }, []);

  if (error) {
    return (
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <Alert tone="warning" title="Could not load your profile">
          {error}
        </Alert>
      </div>
    );
  }
  if (!profile) return <p className="px-4 py-16 text-center text-xs text-muted-foreground">Loading your profile…</p>;
  return <ProfileView profile={profile} setProfile={setProfile} />;
}

type Save = (job: () => Promise<Profile>, done?: string) => Promise<boolean>;

function ProfileView({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  const { toast } = useToast();
  const [error, setError] = React.useState("");

  // run a save, keep the whole profile the API returns, show the API's own error text
  const save: Save = async (job, done = "Saved.") => {
    setError("");
    try {
      setProfile(await job());
      toast(done, "success");
      return true;
    } catch (e) {
      setError(errorText(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return false;
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">My profile</h1>
        <p className="text-xs text-muted-foreground">Your details, CV and settings. Optional details can wait.</p>
      </div>
      {error && (
        <div className="mb-3">
          <Alert tone="destructive">{error}</Alert>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-3.5">
          <DetailsCard profile={profile} save={save} />
          <SkillsCard profile={profile} save={save} />
          <ExperienceCard profile={profile} save={save} />
          <EducationCard profile={profile} save={save} />
          <PreferencesCard profile={profile} save={save} />
        </div>

        <div className="space-y-3">
          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">Profile completion</p>
                <span className="text-lg font-semibold">{profile.progress.percent}%</span>
              </div>
              <Progress value={profile.progress.percent} className="mt-2" />
              {profile.progress.missing.length > 0 && (
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Still to add: {profile.progress.missing.map((m) => MISSING[m] ?? m).join(", ")}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Searchable profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Toggle
                checked={profile.visibleToRecruiters}
                onChange={(v) =>
                  save(() => patchProfile({ visibleToRecruiters: v }), v ? "Your profile is searchable by employers." : "Your profile is private.")
                }
                label={profile.visibleToRecruiters ? "Visible in candidate search" : "Private profile"}
                description="Separate from applying: applications always share your details with that employer."
              />
              <div className="rounded-md bg-muted/40 p-2 text-[11px] leading-relaxed text-muted-foreground">
                <Eye className="mr-1 inline h-3 w-3" />
                When searchable, employers with CV access can find your profile. They still need permission to download your CV or see contact details.
              </div>
            </CardContent>
          </Card>

          <CvCard />
          <PhoneCard />
          <PrivacyCard />
        </div>
      </div>
      <DeviceSessions />
    </div>
  );
}

// ---------- details ----------
function DetailsCard({ profile, save }: { profile: Profile; save: Save }) {
  const reference = useLoad(loadReference, []).data;
  const [form, setForm] = React.useState({
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    summary: profile.summary ?? "",
    dateOfBirth: profile.dateOfBirth ?? "",
    availability: profile.availability ?? "",
    salary: profile.expectedSalary ? String(profile.expectedSalary.amount / 100) : "",
    openToWork: profile.openToWork,
  });
  // One click: the name from the sign-in provider goes into the form. It is saved only when you press Save changes.
  const me = useAuthStore((s) => s.user);
  const [photo, setPhoto] = React.useState("");
  const [filled, setFilled] = React.useState(false);
  const provider = me?.photoUrl?.includes("licdn.com") ? "LinkedIn" : me?.photoUrl?.includes("googleusercontent.com") ? "Google" : "";
  const useProvider = () => {
    if (!me) return;
    if (me.fullName) setForm((f) => ({ ...f, fullName: me.fullName ?? f.fullName }));
    if (me.photoUrl) setPhoto(me.photoUrl);
    setFilled(true);
  };
  const [province, setProvince] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [city, setCity] = React.useState("");
  const [districts, setDistricts] = React.useState<Place[]>([]);
  const [cities, setCities] = React.useState<Place[]>([]);
  React.useEffect(() => {
    setDistricts([]);
    if (province) void loadChildren(province).then(setDistricts);
  }, [province]);
  React.useEffect(() => {
    setCities([]);
    if (district) void loadChildren(district).then(setCities);
  }, [district]);

  const submit = () => {
    const locationId = city || district || undefined;
    const salary = form.salary.trim() === "" ? null : Math.round(Number(form.salary) * 100);
    return save(
      () =>
        patchProfile({
          fullName: form.fullName.trim(),
          headline: form.headline.trim() || null,
          summary: form.summary.trim() || null,
          dateOfBirth: form.dateOfBirth || null,
          availability: form.availability || null,
          expectedSalary: salary,
          salaryCurrency: salary === null ? null : "LKR",
          openToWork: form.openToWork,
          ...(locationId ? { locationId } : {}),
        }),
      "Profile saved. Future applications use these details; past ones stay unchanged.",
    );
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Details</CardTitle>
        <div className="flex gap-2">
          {provider && (
            <Button size="sm" variant="outline" onClick={useProvider}>
              Use my {provider}
            </Button>
          )}
          <Button size="sm" onClick={submit}>
            <Save className="h-3.5 w-3.5" /> Save changes
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {filled && !photo && <p className="text-[11px] text-muted-foreground sm:col-span-2">Name taken from {provider}. The photo link has expired, so it is not shown. Check the name, then press Save changes.</p>}
        {photo && (
          <div className="flex items-center gap-3 sm:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setPhoto("")} className="h-12 w-12 rounded-full border border-border object-cover" />
            <p className="text-[11px] text-muted-foreground">
              Your {provider} photo and name. Your email is {me?.email}. Check the name, then press Save changes. The photo is shown here only; Career141 does not store or use it.
            </p>
          </div>
        )}
        <Field label="Full name" required>
          <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </Field>
        <Field label="Date of birth" optional hint="Only you can see it.">
          <Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
        </Field>
        <Field label="Headline" className="sm:col-span-2" hint="Appears at the top of your profile and applications.">
          <Input value={form.headline} maxLength={160} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
        </Field>
        <Field label="Summary" optional className="sm:col-span-2">
          <Textarea value={form.summary} rows={4} maxLength={2000} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
        </Field>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-xs font-medium">
            Location {profile.location && <span className="font-normal text-muted-foreground">· now: {profile.location.name}</span>}
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <Select
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                setDistrict("");
                setCity("");
              }}
              aria-label="Province"
            >
              <option value="">Province</option>
              {(reference?.provinces ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setCity("");
              }}
              aria-label="District"
              disabled={!province}
            >
              <option value="">District</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" disabled={!district}>
              <option value="">City</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <Field label="When can you start?">
          <Select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
            <option value="">Not set</option>
            {AVAILABILITY.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Expected monthly salary (LKR)" optional hint="Used only for matching context, never shown publicly.">
          <Input type="number" min={0} value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Toggle
            checked={form.openToWork}
            onChange={(v) => setForm({ ...form, openToWork: v })}
            label="Open to work"
            description="Turning it on confirms your availability today."
          />
          {profile.availabilityConfirmedAt && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Availability last confirmed {new Date(profile.availabilityConfirmedAt).toLocaleDateString()}.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- skills ----------
function SkillsCard({ profile, save }: { profile: Profile; save: Save }) {
  const [q, setQ] = React.useState("");
  const [found, setFound] = React.useState<Ref[]>([]);
  React.useEffect(() => {
    if (q.trim().length < 2) {
      setFound([]);
      return;
    }
    const t = setTimeout(() => searchSkills(q.trim()).then(setFound, () => setFound([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  const current = profile.skills.map((s) => ({ skillId: s.skillId, years: s.years }));
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Skills</CardTitle>
        <Badge tone="muted">{profile.skills.length} listed</Badge>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {profile.skills.map((s) => (
            <span key={s.skillId} className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-soft px-2 py-1 text-xs text-primary">
              {s.name}
              <button aria-label={`Remove ${s.name}`} onClick={() => save(() => setSkills(current.filter((x) => x.skillId !== s.skillId)), "Skill removed.")}>
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a skill to add, for example Java" />
        {found.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {found
              .filter((f) => !profile.skills.some((s) => s.skillId === f.id))
              .map((f) => (
                <button
                  key={f.id}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs hover:bg-muted"
                  onClick={async () => {
                    if (await save(() => setSkills([...current, { skillId: f.id }]), `${f.name} added.`)) {
                      setQ("");
                      setFound([]);
                    }
                  }}
                >
                  <Plus className="h-2.5 w-2.5" /> {f.name}
                </button>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------- experience ----------
interface ExpForm {
  jobTitle: string;
  companyName: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
}
const emptyExp: ExpForm = { jobTitle: "", companyName: "", startDate: "", endDate: "", isCurrent: false, description: "" };

function ExperienceCard({ profile, save }: { profile: Profile; save: Save }) {
  const [editing, setEditing] = React.useState<string | null>(null); // an item id, or "new"
  const [form, setForm] = React.useState<ExpForm>(emptyExp);

  const open = (e?: Experience) => {
    setEditing(e ? e.id : "new");
    setForm(
      e
        ? { jobTitle: e.jobTitle, companyName: e.companyName, startDate: e.startDate ?? "", endDate: e.endDate ?? "", isCurrent: e.isCurrent, description: e.description ?? "" }
        : emptyExp,
    );
  };
  const submit = async () => {
    const body = {
      jobTitle: form.jobTitle.trim(),
      companyName: form.companyName.trim(),
      startDate: form.startDate,
      isCurrent: form.isCurrent,
      endDate: form.isCurrent ? null : form.endDate || null,
      description: form.description.trim() || null,
    };
    const id = editing as string;
    const ok = await save(() => (id === "new" ? addItem("experiences", body) : editItem("experiences", id, body)), "Experience saved.");
    if (ok) setEditing(null);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Work experience</CardTitle>
        <Button variant="outline" size="sm" onClick={() => open()}>
          <Plus className="h-3 w-3" /> Add role
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="grid gap-2 rounded-md border border-primary/30 p-3 sm:grid-cols-2">
            <Field label="Job title" required>
              <Input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            </Field>
            <Field label="Company" required>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </Field>
            <Field label="Start date" required>
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </Field>
            <Field label="End date">
              <Input type="date" value={form.endDate} disabled={form.isCurrent} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle checked={form.isCurrent} onChange={(v) => setForm({ ...form, isCurrent: v })} label="I work here now" />
            </div>
            <Field label="Description" optional className="sm:col-span-2">
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <Button size="sm" disabled={!form.jobTitle.trim() || !form.companyName.trim() || !form.startDate} onClick={submit}>
                Save role
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {profile.experiences.map((e) => (
          <div key={e.id} className="flex items-start justify-between gap-2 rounded-md border border-border p-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold">{e.jobTitle}</p>
              <p className="text-xs text-muted-foreground">
                {e.companyName} · {e.startDate} — {e.isCurrent ? "Present" : (e.endDate ?? "")}
              </p>
              {e.description && <p className="mt-1 text-xs text-muted-foreground">{e.description}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" aria-label="Edit role" onClick={() => open(e)}>
                <Pencil className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Remove role" onClick={() => save(() => removeItem("experiences", e.id), "Role removed.")}>
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {profile.experiences.length === 0 && !editing && <p className="text-xs text-muted-foreground">No experience added yet.</p>}
      </CardContent>
    </Card>
  );
}

// ---------- education ----------
interface EduForm {
  educationLevelId: string;
  institution: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
}
const emptyEdu: EduForm = { educationLevelId: "", institution: "", fieldOfStudy: "", startYear: "", endYear: "" };

function EducationCard({ profile, save }: { profile: Profile; save: Save }) {
  const levels = useLoad(listEducationLevels, []).data ?? [];
  const [editing, setEditing] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<EduForm>(emptyEdu);

  const open = (e?: Education) => {
    setEditing(e ? e.id : "new");
    setForm(
      e
        ? { educationLevelId: e.educationLevel?.id ?? "", institution: e.institution, fieldOfStudy: e.fieldOfStudy ?? "", startYear: e.startYear?.toString() ?? "", endYear: e.endYear?.toString() ?? "" }
        : emptyEdu,
    );
  };
  const submit = async () => {
    const body = {
      educationLevelId: form.educationLevelId,
      institution: form.institution.trim(),
      fieldOfStudy: form.fieldOfStudy.trim() || null,
      startYear: form.startYear ? Number(form.startYear) : null,
      endYear: form.endYear ? Number(form.endYear) : null,
    };
    const id = editing as string;
    const ok = await save(() => (id === "new" ? addItem("educations", body) : editItem("educations", id, body)), "Education saved.");
    if (ok) setEditing(null);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Education</CardTitle>
        <Button variant="outline" size="sm" onClick={() => open()}>
          <Plus className="h-3 w-3" /> Add qualification
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {editing && (
          <div className="grid gap-2 rounded-md border border-primary/30 p-3 sm:grid-cols-2">
            <Field label="Level" required>
              <Select value={form.educationLevelId} onChange={(e) => setForm({ ...form, educationLevelId: e.target.value })}>
                <option value="">Choose a level</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Institution" required>
              <Input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            </Field>
            <Field label="Field of study" optional>
              <Input value={form.fieldOfStudy} onChange={(e) => setForm({ ...form, fieldOfStudy: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="From (year)" optional>
                <Input type="number" value={form.startYear} onChange={(e) => setForm({ ...form, startYear: e.target.value })} />
              </Field>
              <Field label="To (year)" optional>
                <Input type="number" value={form.endYear} onChange={(e) => setForm({ ...form, endYear: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button size="sm" disabled={!form.educationLevelId || !form.institution.trim()} onClick={submit}>
                Save
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {profile.educations.map((e) => (
          <div key={e.id} className="flex items-start justify-between gap-2 rounded-md border border-border p-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold">{[e.educationLevel?.name, e.fieldOfStudy].filter(Boolean).join(" · ")}</p>
              <p className="text-xs text-muted-foreground">
                {e.institution}
                {e.startYear || e.endYear ? ` · ${e.startYear ?? ""}–${e.endYear ?? ""}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" aria-label="Edit qualification" onClick={() => open(e)}>
                <Pencil className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Remove qualification" onClick={() => save(() => removeItem("educations", e.id), "Qualification removed.")}>
                <Trash2 className="h-3 w-3 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {profile.educations.length === 0 && !editing && <p className="text-xs text-muted-foreground">No qualifications added yet.</p>}
      </CardContent>
    </Card>
  );
}

// ---------- job preferences ----------
function PreferencesCard({ profile, save }: { profile: Profile; save: Save }) {
  const reference = useLoad(loadReference, []).data;
  const p = profile.preferences;
  const [functions, setFunctions] = React.useState<string[]>(p?.jobFunctionIds ?? []);
  const [types, setTypes] = React.useState<string[]>(p?.employmentTypes ?? []);
  const [places, setPlaces] = React.useState<string[]>(p?.workplaceTypes ?? []);
  const [relocate, setRelocate] = React.useState(p?.willingToRelocate ?? false);
  const flip = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Job preferences</CardTitle>
        <Button
          size="sm"
          onClick={() =>
            save(
              // the set is replaced as a whole, so the places already saved are sent back unchanged
              () => setPreferences({ jobFunctionIds: functions, locationIds: p?.locationIds ?? [], employmentTypes: types, workplaceTypes: places, willingToRelocate: relocate }),
              "Preferences saved.",
            )
          }
        >
          <Save className="h-3.5 w-3.5" /> Save preferences
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <Chips title="Roles you want (up to 20)" options={(reference?.jobFunctions ?? []).map((f): [string, string] => [f.id, f.name])} value={functions} onFlip={(v) => flip(functions, setFunctions, v)} />
        <Chips title="Job type" options={EMPLOYMENT} value={types} onFlip={(v) => flip(types, setTypes, v)} />
        <Chips title="Where you work" options={WORKPLACE} value={places} onFlip={(v) => flip(places, setPlaces, v)} />
        <Toggle checked={relocate} onChange={setRelocate} label="Willing to relocate" />
      </CardContent>
    </Card>
  );
}

function Chips({ title, options, value, onFlip }: { title: string; options: [string, string][]; value: string[]; onFlip: (v: string) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value.includes(v)}
            onClick={() => onFlip(v)}
            className={`rounded-full border px-2.5 py-1 text-xs ${value.includes(v) ? "border-primary bg-primary-soft text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
