"use client";

import * as React from "react";
import {
  BadgeCheck,
  Check,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { usePlatformStore } from "@/store/usePlatformStore";
import { DeviceSessions } from "@/components/shared/DeviceSessions";
import type { Candidate, CandidateEducation, CandidateExperience, CVFile } from "@/types";
import { formatDate, uid } from "@/lib/utils";
import { profileCompletion, reviewDue } from "@/lib/profile";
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

export function CandidateProfile({ candidate }: { candidate: Candidate }) {
  const store = usePlatformStore();
  const { toast } = useToast();
  const completion = profileCompletion(candidate);
  const [form, setForm] = React.useState({
    name: candidate.name,
    email: candidate.email,
    phone: candidate.phone,
    headline: candidate.headline,
    summary: candidate.summary,
    city: candidate.city,
    district: candidate.district,
    availability: candidate.availability,
    workPreference: candidate.workPreference,
    expectedSalary: candidate.expectedSalary,
  });
  const [skills, setSkills] = React.useState<string[]>(candidate.skills);
  const [skillDraft, setSkillDraft] = React.useState("");
  const [experience, setExperience] = React.useState<CandidateExperience[]>(candidate.experience);
  const [education, setEducation] = React.useState<CandidateEducation[]>(candidate.education);
  const [languages, setLanguages] = React.useState(candidate.languages.join(", "));

  React.useEffect(() => {
    setForm({
      name: candidate.name,
      email: candidate.email,
      phone: candidate.phone,
      headline: candidate.headline,
      summary: candidate.summary,
      city: candidate.city,
      district: candidate.district,
      availability: candidate.availability,
      workPreference: candidate.workPreference,
      expectedSalary: candidate.expectedSalary,
    });
    setSkills(candidate.skills);
    setExperience(candidate.experience);
    setEducation(candidate.education);
    setLanguages(candidate.languages.join(", "));
  }, [candidate.id]);

  const save = () => {
    store.updateCandidate(candidate.id, {
      ...form,
      skills,
      experience,
      education,
      languages: languages.split(",").map((l) => l.trim()).filter(Boolean),
    });
    toast("Profile updated. Future applications use these details; past snapshots stay unchanged.", "success");
  };

  const uploadCv = (file: File) => {
    const cv: CVFile = {
      id: uid("cv"),
      label: file.name.replace(/\.(pdf|docx?|txt)$/i, ""),
      fileName: file.name,
      updatedAt: new Date().toISOString(),
      content: {
        headline: form.headline,
        summary: form.summary,
        skills,
        yearsExperience: candidate.yearsExperience,
        education: education.map((e) => e.qualification).join(", "),
        experience: experience.map((e) => ({ title: e.title, company: e.company, period: e.period, description: e.description })),
      },
    };
    store.addCandidateCv(candidate.id, cv);
    toast("CV uploaded. Extraction review is ready below.", "success");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">My profile</h1>
          <p className="text-xs text-muted-foreground">
            Editable CV sections, visibility controls and extraction review. Optional profile details can wait.
          </p>
        </div>
        <Button onClick={save}>
          <Save className="h-3.5 w-3.5" /> Save changes
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-3.5">
          {candidate.extractionPending && (
            <Card className="border-info/30 bg-info-soft/30">
              <CardContent className="space-y-2">
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                  <div className="flex-1">
                    <p className="text-xs font-semibold">CV extraction review</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      We extracted the following from your latest upload. Confirm to apply it to your profile, or edit any field first.
                    </p>
                  </div>
                </div>
                <div className="grid gap-2 rounded-md border border-border bg-card p-2.5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground">Headline</p>
                    <p className="font-medium">{candidate.headline}</p>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground">Skills found</p>
                    <p className="font-medium">{candidate.skills.slice(0, 4).join(", ")}</p>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground">Experience</p>
                    <p className="font-medium">{candidate.yearsExperience} years</p>
                  </div>
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground">Education</p>
                    <p className="font-medium">{candidate.education[0]?.qualification}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      store.updateCandidate(candidate.id, { extractionPending: false });
                      toast("Extracted details confirmed and applied.", "success");
                    }}
                  >
                    <Check className="h-3.5 w-3.5" /> Confirm extraction
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      store.updateCandidate(candidate.id, { extractionPending: false });
                      toast("Extraction discarded. Your existing details were kept.", "info");
                    }}
                  >
                    Discard
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {reviewDue(candidate) && !candidate.reminderDismissed && (
            <Alert
              tone="warning"
              title="Six-month profile review"
              action={
                <button
                  onClick={() => {
                    store.dismissProfileReminder(candidate.id);
                    toast("Reminder dismissed for six months.", "info");
                  }}
                  className="text-[11px] underline"
                >
                  Dismiss
                </button>
              }
            >
              Your profile was last reviewed on {formatDate(candidate.profileUpdatedAt)}. Confirm your skills and availability are
              still current — updating is optional.
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Personal details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" required>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Email" required>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Phone" required>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </Field>
              <Field label="District">
                <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                  {["Colombo", "Kandy", "Galle", "Kurunegala", "Gampaha", "Matara"].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Languages" optional hint="Comma separated">
                <Input value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder="English, Sinhala, Tamil" />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Professional summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Headline" required hint="Appears at the top of your profile and applications.">
                <Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
              </Field>
              <Field label="Summary" optional>
                <Textarea value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} rows={4} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Skills</CardTitle>
              <Badge tone="muted">{skills.length} listed</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-soft px-2 py-1 text-xs text-primary"
                  >
                    {skill}
                    <button onClick={() => setSkills(skills.filter((s) => s !== skill))} aria-label={`Remove ${skill}`}>
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && skillDraft.trim()) {
                      e.preventDefault();
                      if (!skills.includes(skillDraft.trim())) setSkills([...skills, skillDraft.trim()]);
                      setSkillDraft("");
                    }
                  }}
                  placeholder="Add a skill and press Enter"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (skillDraft.trim() && !skills.includes(skillDraft.trim())) setSkills([...skills, skillDraft.trim()]);
                    setSkillDraft("");
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Work experience</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setExperience([
                    { id: uid("exp"), title: "", company: "", period: "", description: "" },
                    ...experience,
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Add role
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {experience.map((exp, i) => (
                <div key={exp.id} className="rounded-md border border-border p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Job title" required>
                      <Input
                        value={exp.title}
                        onChange={(e) => setExperience(experience.map((x) => (x.id === exp.id ? { ...x, title: e.target.value } : x)))}
                      />
                    </Field>
                    <Field label="Company" required>
                      <Input
                        value={exp.company}
                        onChange={(e) => setExperience(experience.map((x) => (x.id === exp.id ? { ...x, company: e.target.value } : x)))}
                      />
                    </Field>
                    <Field label="Period">
                      <Input
                        value={exp.period}
                        onChange={(e) => setExperience(experience.map((x) => (x.id === exp.id ? { ...x, period: e.target.value } : x)))}
                        placeholder="2021 — Present"
                      />
                    </Field>
                    <div className="flex items-end justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setExperience(experience.filter((x) => x.id !== exp.id))}
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </Button>
                    </div>
                  </div>
                  <Field label="Description" optional className="mt-2">
                    <Textarea
                      value={exp.description}
                      rows={2}
                      onChange={(e) =>
                        setExperience(experience.map((x) => (x.id === exp.id ? { ...x, description: e.target.value } : x)))
                      }
                    />
                  </Field>
                  <p className="mt-1 text-[11px] text-muted-foreground">Role {i + 1}</p>
                </div>
              ))}
              {experience.length === 0 && <p className="text-xs text-muted-foreground">No experience added yet.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Education</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEducation([{ id: uid("edu"), qualification: "", institution: "", year: "" }, ...education])}
              >
                <Plus className="h-3 w-3" /> Add qualification
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_80px_auto]">
                  <Field label="Qualification">
                    <Input
                      value={edu.qualification}
                      onChange={(e) => setEducation(education.map((x) => (x.id === edu.id ? { ...x, qualification: e.target.value } : x)))}
                    />
                  </Field>
                  <Field label="Institution">
                    <Input
                      value={edu.institution}
                      onChange={(e) => setEducation(education.map((x) => (x.id === edu.id ? { ...x, institution: e.target.value } : x)))}
                    />
                  </Field>
                  <Field label="Year">
                    <Input
                      value={edu.year}
                      onChange={(e) => setEducation(education.map((x) => (x.id === edu.id ? { ...x, year: e.target.value } : x)))}
                    />
                  </Field>
                  <div className="flex items-end">
                    <Button variant="ghost" size="icon" onClick={() => setEducation(education.filter((x) => x.id !== edu.id))}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Job preferences & availability</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <Field label="Availability">
                <Select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                  {["Immediate", "2 weeks notice", "1 month notice", "Negotiable"].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Preferred arrangement">
                <Select
                  value={form.workPreference}
                  onChange={(e) => setForm({ ...form, workPreference: e.target.value as Candidate["workPreference"] })}
                >
                  {["Onsite", "Hybrid", "Remote"].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Expected monthly salary (LKR)" optional hint="Used only for matching context, never shown publicly.">
                <Input
                  type="number"
                  value={form.expectedSalary}
                  onChange={(e) => setForm({ ...form, expectedSalary: Number(e.target.value) })}
                />
              </Field>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3">
          <Card>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">Profile completion</p>
                <span className="text-lg font-semibold">{completion.percent}%</span>
              </div>
              <Progress value={completion.percent} className="mt-2" />
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {completion.done}/{completion.total} sections · optional details can wait
              </p>
              {completion.missing.length > 0 && (
                <p className="mt-1 text-[11px] text-muted-foreground">Missing: {completion.missing.join(", ")}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Searchable profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Toggle
                checked={candidate.visibility === "Searchable"}
                onChange={(v) => {
                  store.setCandidateVisibility(candidate.id, v ? "Searchable" : "Private");
                  toast(v ? "Profile is searchable by permitted recruiters" : "Profile is private", "info");
                }}
                label={candidate.visibility === "Searchable" ? "Visible in candidate search" : "Private profile"}
                description="Separate from applying: applications always share your details with that employer."
              />
              <div className="rounded-md bg-muted/40 p-2 text-[11px] leading-relaxed text-muted-foreground">
                <Eye className="mr-1 inline h-3 w-3" />
                When searchable, employers with CV access can find your profile. They still need permission to download your CV
                or see contact details.
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                CV files <Badge tone="muted">{candidate.cvFiles.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {candidate.cvFiles.map((cv) => (
                <div key={cv.id} className="rounded-md border border-border p-2">
                  <div className="flex items-start gap-2">
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{cv.label}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{cv.fileName}</p>
                      <p className="text-[11px] text-muted-foreground">Updated {formatDate(cv.updatedAt)}</p>
                    </div>
                    {candidate.defaultCvId === cv.id ? (
                      <Badge tone="success">
                        <BadgeCheck className="mr-0.5 h-2.5 w-2.5" /> Default
                      </Badge>
                    ) : (
                      <button
                        onClick={() => {
                          store.setDefaultCv(candidate.id, cv.id);
                          toast("Default CV updated", "info");
                        }}
                        className="text-[11px] text-primary hover:underline"
                      >
                        Set default
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-2 text-xs font-medium text-primary hover:bg-muted/40">
                <Upload className="h-3 w-3" /> Upload CV
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadCv(file);
                  }}
                />
              </label>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Uploads are stored with the application snapshot at submission time. Replacing a CV never changes past applications.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-muted/30">
            <CardContent className="text-[11px] leading-relaxed text-muted-foreground">
              <p className="mb-1 flex items-center gap-1 font-semibold text-foreground">
                <EyeOff className="h-3 w-3" /> Privacy
              </p>
              Your contact details are shared only with employers you apply to, or where a package permits contact access. You can
              switch visibility off at any time.
            </CardContent>
          </Card>
        </div>
      </div>
      <DeviceSessions />
    </div>
  );
}
