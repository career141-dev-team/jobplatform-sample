"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSeed } from "@/data/seed";
import type {
  AdminRole,
  AppNotification,
  Application,
  ApplicationDraft,
  AuditEntry,
  Candidate,
  Company,
  Conversation,
  CountryCode,
  CVConflict,
  CVFile,
  Invoice,
  Job,
  JobReport,
  MatchResult,
  Package,
  PipelineStage,
  PublicationState,
  Role,
  Session,
  SupportTicket,
  TeamMember,
} from "@/types";
import { matchCandidateToJob, matchProfile } from "@/lib/matching";
import { daysFromNow, uid } from "@/lib/utils";

interface ActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

interface PlatformData {
  companies: Company[];
  candidates: Candidate[];
  jobs: Job[];
  applications: Application[];
  drafts: ApplicationDraft[];
  invoices: Invoice[];
  conversations: Conversation[];
  notifications: AppNotification[];
  packages: Package[];
  jobReports: JobReport[];
  tickets: SupportTicket[];
  cvConflicts: CVConflict[];
  adminRoles: AdminRole[];
  audit: AuditEntry[];
}

export interface PlatformState extends PlatformData {
  phase: 1 | 2;
  country: CountryCode;
  theme: "light" | "dark";
  session: Session;

  setPhase: (phase: 1 | 2) => void;
  setCountry: (country: CountryCode) => void;
  setTheme: (theme: "light" | "dark") => void;
  setSession: (session: Session) => void;
  signInCandidate: (candidateId: string) => void;
  signInEmployer: (companyId: string) => void;
  adminStepOne: (email: string, password: string) => ActionResult;
  adminStepTwo: (code: string) => ActionResult;
  signOut: () => void;
  signupCandidate: (input: { name: string; email: string; password: string; city?: string }) => ActionResult;
  signupEmployer: (input: {
    contactName: string;
    company: string;
    workEmail: string;
    password: string;
    hiringCountry: CountryCode;
  }) => ActionResult;

  toggleSaveJob: (candidateId: string, jobId: string) => void;
  saveSearch: (candidateId: string, name: string, query: string, filterCount: number) => void;
  removeSavedSearch: (candidateId: string, searchId: string) => void;
  toggleFollowCompany: (candidateId: string, companyId: string) => void;
  reportJob: (
    jobId: string,
    candidateId: string,
    reason: string,
    detail: string,
  ) => ActionResult;

  applyToJob: (input: {
    jobId: string;
    candidateId: string;
    cvId: string;
    answers: Record<string, string>;
    contact: { name: string; email: string; phone: string };
    source?: Application["source"];
  }) => ActionResult;
  saveApplicationDraft: (input: {
    jobId: string;
    candidateId: string;
    step: number;
    cvId: string;
    answers: Record<string, string>;
    contact: { name: string; email: string; phone: string };
  }) => void;
  withdrawApplication: (applicationId: string) => ActionResult;

  updateCandidate: (candidateId: string, patch: Partial<Candidate>) => void;
  addCandidateCv: (candidateId: string, cv: CVFile) => void;
  setDefaultCv: (candidateId: string, cvId: string) => void;
  setCandidateVisibility: (candidateId: string, visibility: Candidate["visibility"]) => void;
  dismissProfileReminder: (candidateId: string) => void;
  updateAlerts: (candidateId: string, alerts: Partial<Candidate["alerts"]>) => void;

  recordCvActivity: (applicationId: string, kind: "view" | "download", actor?: string) => ActionResult;
  sendMessage: (input: {
    conversationId?: string;
    jobId: string;
    candidateId: string;
    companyId: string;
    from: "candidate" | "employer";
    body: string;
    authorName: string;
  }) => ActionResult;
  markConversationRead: (conversationId: string, reader: "candidate" | "employer") => void;

  setApplicationStage: (applicationId: string, stage: PipelineStage) => void;
  addInternalNote: (applicationId: string, author: string, body: string) => void;
  scheduleInterview: (
    applicationId: string,
    slot: { date: string; time: string; mode: "Video" | "Phone" | "Onsite"; location: string; notes?: string },
  ) => ActionResult;
  toggleClientApproval: (applicationId: string) => void;
  rateApplication: (applicationId: string, rating: number) => void;

  saveJob: (job: Job) => ActionResult;
  publishJob: (input: {
    jobId: string;
    packageId: string;
    method: string;
    outcome: "success" | "failed";
    useCredit?: boolean;
  }) => ActionResult;
  retryPayment: (jobId: string, method: string) => ActionResult;
  duplicateJob: (jobId: string) => ActionResult;
  setJobPublication: (jobId: string, state: PublicationState) => void;
  closeJob: (jobId: string) => ActionResult;
  renewJob: (jobId: string) => ActionResult;
  deleteDraftJob: (jobId: string) => void;
  bumpJobViews: (jobId: string) => void;

  updateCompany: (companyId: string, patch: Partial<Company>) => void;
  inviteTeamMember: (companyId: string, member: Omit<TeamMember, "id">) => ActionResult;
  updateTeamPermissions: (companyId: string, memberId: string, permissions: Partial<TeamMember["permissions"]>) => void;
  removeTeamMember: (companyId: string, memberId: string) => ActionResult;

  downloadSearchCv: (companyId: string, candidateId: string) => ActionResult;
  saveEmployerSearch: (companyId: string, name: string, query: string) => void;
  purchasePackage: (companyId: string, packageId: string, method: string) => ActionResult;

  markNotificationsRead: (audience: AppNotification["audience"], recipientId: string) => void;
  markNotificationRead: (notificationId: string) => void;

  verifyCompany: (companyId: string, status: Company["verificationStatus"], note?: string) => ActionResult;
  requestCompanyDetails: (companyId: string, note: string) => ActionResult;
  moderateJob: (input: {
    jobId: string;
    reportId?: string;
    action: "keep" | "edits" | "remove";
    message: string;
  }) => ActionResult;
  resolveInvoice: (invoiceId: string, action: "refund" | "reconcile") => ActionResult;
  savePackage: (pkg: Package) => ActionResult;
  resolveCvConflict: (conflictId: string, decision: "keep" | "accept") => void;
  updateTicket: (ticketId: string, patch: Partial<SupportTicket>) => ActionResult;
  addTicketReply: (ticketId: string, author: string, body: string) => void;
  updateAdminRole: (roleId: string, patch: Partial<AdminRole>) => void;
  addAdminRole: (role: AdminRole) => ActionResult;
  logAdminAction: (action: string, target: string, detail: string) => void;

  resetDemo: () => void;
}

const initialSeed = createSeed();

function auditEntry(actor: string, role: Role | "system", action: string, target: string, detail: string): AuditEntry {
  return { id: uid("aud"), at: new Date().toISOString(), actor, role, action, target, detail };
}

const defaultSession: Session = { role: "guest" };

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set, get) => ({
      ...initialSeed,
      phase: 1,
      country: "LK",
      theme: "light",
      session: defaultSession,

      setPhase: (phase) => set({ phase }),
      setCountry: (country) => set({ country }),
      setTheme: (theme) => set({ theme }),
      setSession: (session) => set({ session }),

      signInCandidate: (candidateId) => set({ session: { role: "candidate", candidateId } }),
      signInEmployer: (companyId) => {
        const company = get().companies.find((c) => c.id === companyId);
        set({
          session: { role: "employer", companyId, employerMemberId: company?.team[0]?.id },
        });
      },
      adminStepOne: (email, password) => {
        const admin = get().adminRoles.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
        if (!admin) return { ok: false, message: "No staff account found for that email." };
        if (password.length < 6) return { ok: false, message: "Password must be at least 6 characters." };
        return { ok: true, message: `Verification code sent to ${admin.email}. Demo code: 141141`, id: admin.id };
      },
      adminStepTwo: (code) => {
        if (code.trim() !== "141141") return { ok: false, message: "Incorrect verification code. Demo code is 141141." };
        const admin = get().adminRoles[0];
        set({
          session: { role: "admin", adminId: admin.id, adminTwoFactorPassed: true },
        });
        return { ok: true, message: "Two-step verification complete. Welcome back." };
      },
      signOut: () => set({ session: defaultSession }),

      signupCandidate: ({ name, email, password, city }) => {
        if (!name.trim() || !email.trim()) return { ok: false, message: "Name and email are required." };
        if (password.length < 6) return { ok: false, message: "Password must be at least 6 characters." };
        if (get().candidates.some((c) => c.email.toLowerCase() === email.toLowerCase())) {
          return { ok: false, message: "An account already exists for this email. Try signing in." };
        }
        const id = uid("cand");
        const candidate: Candidate = {
          id,
          name: name.trim(),
          email: email.trim(),
          phone: "",
          headline: "Candidate on Career141",
          summary: "",
          city: city ?? "Colombo",
          district: "Colombo",
          country: "LK",
          skills: [],
          experience: [],
          education: [],
          languages: [],
          yearsExperience: 0,
          availability: "Negotiable",
          workPreference: "Hybrid",
          expectedSalary: 0,
          visibility: "Searchable",
          cvFiles: [],
          defaultCvId: "",
          savedJobIds: [],
          savedSearches: [],
          followedCompanyIds: [],
          alerts: { frequency: "Weekly", email: true, inApp: true, paused: false, keywords: "" },
          profileUpdatedAt: new Date().toISOString(),
          reminderDismissed: false,
          extractionPending: false,
          collectionFlags: [],
        };
        set((state) => ({
          candidates: [candidate, ...state.candidates],
          session: { role: "candidate", candidateId: id },
          audit: [auditEntry(name, "candidate", "Candidate account created", email, "Email verification simulated."), ...state.audit],
        }));
        return { ok: true, message: "Account created. Add your details to improve your matches.", id };
      },

      signupEmployer: ({ contactName, company, workEmail, password, hiringCountry }) => {
        if (!contactName.trim() || !company.trim() || !workEmail.trim()) {
          return { ok: false, message: "Contact name, company and work email are required." };
        }
        if (password.length < 6) return { ok: false, message: "Password must be at least 6 characters." };
        if (get().companies.some((c) => c.workEmail.toLowerCase() === workEmail.toLowerCase())) {
          return { ok: false, message: "A company account already uses this work email." };
        }
        const id = uid("co");
        const newCompany: Company = {
          id,
          name: company.trim(),
          initials: company
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase())
            .join(""),
          logoColor: "#0f766e",
          industry: "Other",
          verified: false,
          verificationStatus: "Unverified",
          about: "",
          website: "",
          locations: [],
          contactName,
          workEmail,
          phone: "",
          registrationNo: "",
          hiringCountry,
          createdAt: new Date().toISOString(),
          kycComplete: false,
          missingDetails: ["Company description", "Business registration certificate", "Registered address"],
          credits: { jobPosts: 0, cvDownloads: 0, expiresAt: new Date().toISOString() },
          team: [
            {
              id: uid("tm"),
              name: contactName,
              email: workEmail,
              role: "Owner",
              permissions: { postJobs: true, viewCVs: true, downloadCVs: true, message: true, manageBilling: true },
            },
          ],
        };
        set((state) => ({
          companies: [newCompany, ...state.companies],
          session: { role: "employer", companyId: id },
          audit: [
            auditEntry(contactName, "employer", "Employer account created", company, `Hiring country ${hiringCountry}.`),
            ...state.audit,
          ],
        }));
        return { ok: true, message: "Company account created. Add your company details next.", id };
      },

      toggleSaveJob: (candidateId, jobId) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId
              ? {
                  ...c,
                  savedJobIds: c.savedJobIds.includes(jobId)
                    ? c.savedJobIds.filter((j) => j !== jobId)
                    : [jobId, ...c.savedJobIds],
                }
              : c,
          ),
        })),

      saveSearch: (candidateId, name, query, filterCount) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId
              ? {
                  ...c,
                  savedSearches: [
                    { id: uid("ss"), name, query, createdAt: new Date().toISOString(), filterCount },
                    ...c.savedSearches,
                  ],
                }
              : c,
          ),
        })),

      removeSavedSearch: (candidateId, searchId) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId
              ? { ...c, savedSearches: c.savedSearches.filter((s) => s.id !== searchId) }
              : c,
          ),
        })),

      toggleFollowCompany: (candidateId, companyId) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId
              ? {
                  ...c,
                  followedCompanyIds: c.followedCompanyIds.includes(companyId)
                    ? c.followedCompanyIds.filter((id) => id !== companyId)
                    : [...c.followedCompanyIds, companyId],
                }
              : c,
          ),
        })),

      reportJob: (jobId, candidateId, reason, detail) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        const report: JobReport = {
          id: uid("rep"),
          jobId,
          candidateId,
          reason,
          detail,
          at: new Date().toISOString(),
          status: "Open",
        };
        set((state) => ({
          jobReports: [report, ...state.jobReports],
          notifications: [
            {
              id: uid("not"),
              audience: "admin",
              recipientId: "admin",
              title: "Job reported by candidate",
              body: `A candidate reported "${job.title}" for ${reason.toLowerCase()}.`,
              at: new Date().toISOString(),
              read: false,
              href: "/admin/jobs",
              kind: "moderation",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry("Candidate", "candidate", "Job reported", job.title, reason),
            ...state.audit,
          ],
        }));
        return { ok: true, message: "Report received. Our moderation team will review it within one business day." };
      },

      applyToJob: ({ jobId, candidateId, cvId, answers, contact, source }) => {
        const state = get();
        const job = state.jobs.find((j) => j.id === jobId);
        const candidate = state.candidates.find((c) => c.id === candidateId);
        if (!job || !candidate) return { ok: false, message: "Job or candidate not found." };
        if (state.applications.some((a) => a.jobId === jobId && a.candidateId === candidateId && !a.withdrawn)) {
          return { ok: false, message: "You have already applied to this job." };
        }
        if (job.publicationState !== "Live") return { ok: false, message: "This vacancy is no longer accepting applications." };
        const cv = candidate.cvFiles.find((f) => f.id === cvId) ?? candidate.cvFiles[0];
        const now = new Date().toISOString();
        const application: Application = {
          id: uid("app"),
          jobId,
          candidateId,
          companyId: job.companyId,
          submittedAt: now,
          stage: "Application Received",
          snapshot: {
            cvLabel: cv?.label ?? "No CV attached",
            cvFileName: cv?.fileName ?? "",
            cv: cv
              ? JSON.parse(JSON.stringify(cv.content))
              : {
                  headline: candidate.headline,
                  summary: candidate.summary,
                  skills: [...candidate.skills],
                  yearsExperience: candidate.yearsExperience,
                  education: candidate.education.map((e) => e.qualification).join(", "),
                  experience: candidate.experience.map((e) => ({
                    title: e.title,
                    company: e.company,
                    period: e.period,
                    description: e.description,
                  })),
                },
            answers: job.questions.map((q) => ({
              questionId: q.id,
              question: q.question,
              answer: answers[q.id] ?? "",
              required: q.required,
            })),
            contact: { ...contact },
            submittedAt: now,
          },
          activity: [{ id: uid("act"), type: "submitted", label: "Application submitted", at: now }],
          cvViewed: false,
          cvDownloaded: false,
          firstViewNotified: false,
          firstDownloadNotified: false,
          internalNotes: [],
          source: source ?? "Career141 search",
        };
        set((s) => ({
          applications: [application, ...s.applications],
          drafts: s.drafts.filter((d) => !(d.jobId === jobId && d.candidateId === candidateId)),
          notifications: [
            {
              id: uid("not"),
              audience: "candidate",
              recipientId: candidateId,
              title: "Application submitted",
              body: `Your application for ${job.title} was submitted to ${s.companies.find((c) => c.id === job.companyId)?.name ?? "the employer"}.`,
              at: now,
              read: false,
              href: `/candidate/applications/${application.id}`,
              kind: "application",
            },
            {
              id: uid("not"),
              audience: "employer",
              recipientId: job.companyId,
              title: "New application received",
              body: `${candidate.name} applied for ${job.title}.`,
              at: now,
              read: false,
              href: `/employer/applications/${application.id}`,
              kind: "application",
            },
            ...s.notifications,
          ],
        }));
        return { ok: true, message: "Application submitted", id: application.id };
      },

      saveApplicationDraft: ({ jobId, candidateId, step, cvId, answers, contact }) =>
        set((state) => {
          const existing = state.drafts.find((d) => d.jobId === jobId && d.candidateId === candidateId);
          const draft: ApplicationDraft = {
            id: existing?.id ?? uid("draft"),
            jobId,
            candidateId,
            step,
            cvId,
            answers,
            contact,
            updatedAt: new Date().toISOString(),
          };
          return {
            drafts: existing
              ? state.drafts.map((d) => (d.id === existing.id ? draft : d))
              : [draft, ...state.drafts],
          };
        }),

      withdrawApplication: (applicationId) => {
        const app = get().applications.find((a) => a.id === applicationId);
        if (!app) return { ok: false, message: "Application not found." };
        if (["Hired", "Rejected", "Withdrawn"].includes(app.stage)) {
          return { ok: false, message: `Applications in ${app.stage} cannot be withdrawn.` };
        }
        const now = new Date().toISOString();
        set((state) => ({
          applications: state.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  stage: "Withdrawn",
                  withdrawn: true,
                  activity: [
                    ...a.activity,
                    { id: uid("act"), type: "withdrawn", label: "Application withdrawn by candidate", at: now },
                  ],
                }
              : a,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: app.companyId,
              title: "Application withdrawn",
              body: `A candidate withdrew their application for ${get().jobs.find((j) => j.id === app.jobId)?.title}.`,
              at: now,
              read: false,
              kind: "application",
            },
            ...state.notifications,
          ],
        }));
        return { ok: true, message: "Application withdrawn. The employer has been notified." };
      },

      updateCandidate: (candidateId, patch) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId ? { ...c, ...patch, profileUpdatedAt: new Date().toISOString() } : c,
          ),
        })),

      addCandidateCv: (candidateId, cv) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId
              ? {
                  ...c,
                  cvFiles: [cv, ...c.cvFiles],
                  defaultCvId: c.defaultCvId || cv.id,
                  extractionPending: true,
                  profileUpdatedAt: new Date().toISOString(),
                }
              : c,
          ),
        })),

      setDefaultCv: (candidateId, cvId) =>
        set((state) => ({
          candidates: state.candidates.map((c) => (c.id === candidateId ? { ...c, defaultCvId: cvId } : c)),
        })),

      setCandidateVisibility: (candidateId, visibility) =>
        set((state) => ({
          candidates: state.candidates.map((c) => (c.id === candidateId ? { ...c, visibility } : c)),
        })),

      dismissProfileReminder: (candidateId) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId ? { ...c, reminderDismissed: true, profileUpdatedAt: new Date().toISOString() } : c,
          ),
        })),

      updateAlerts: (candidateId, alerts) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === candidateId ? { ...c, alerts: { ...c.alerts, ...alerts } } : c,
          ),
        })),

      recordCvActivity: (applicationId, kind, actor) => {
        const state = get();
        const application = state.applications.find((a) => a.id === applicationId);
        if (!application) return { ok: false, message: "Application not found." };
        const job = state.jobs.find((j) => j.id === application.jobId);
        const company = state.companies.find((c) => c.id === application.companyId);
        const candidate = state.candidates.find((c) => c.id === application.candidateId);
        if (!job || !company) return { ok: false, message: "Record incomplete." };

        if (kind === "download") {
          if (company.credits.cvDownloads <= 0) {
            return { ok: false, message: "No CV downloads remaining. Purchase a package to continue." };
          }
          if (application.cvDownloaded && application.firstDownloadNotified) {
            return { ok: true, message: "CV already downloaded — no repeat notification sent." };
          }
        }
        if (kind === "view" && application.cvViewed && application.firstViewNotified) {
          return { ok: true, message: "CV already viewed — repeat views do not trigger a notification." };
        }

        const now = new Date().toISOString();
        const label =
          kind === "view"
            ? `CV viewed by ${company.name}`
            : `CV downloaded by ${company.name}`;

        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  cvViewed: true,
                  cvDownloaded: kind === "download" ? true : a.cvDownloaded,
                  firstViewNotified: kind === "view" ? true : a.firstViewNotified,
                  firstDownloadNotified: kind === "download" ? true : a.firstDownloadNotified,
                  activity: [...a.activity, { id: uid("act"), type: kind === "view" ? "cv-view" : "cv-download", label, at: now, actor }],
                }
              : a,
          ),
          companies: s.companies.map((c) =>
            c.id === company.id && kind === "download"
              ? { ...c, credits: { ...c.credits, cvDownloads: Math.max(0, c.credits.cvDownloads - 1) } }
              : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "candidate",
              recipientId: application.candidateId,
              title: kind === "view" ? "Your CV was viewed" : "Your CV was downloaded",
              body: `Your CV was ${kind === "view" ? "viewed" : "downloaded"} by ${company.name} for ${job.title}.`,
              at: now,
              read: false,
              href: `/candidate/applications/${application.id}`,
              kind: kind === "view" ? "cv-view" : "cv-download",
            },
            ...s.notifications,
          ],
          audit: [
            auditEntry(actor ?? company.name, "employer", kind === "view" ? "CV viewed" : "CV downloaded", `${candidate?.name ?? "Candidate"} · ${job.title}`, "First valid activity notification sent once."),
            ...s.audit,
          ],
        }));
        return {
          ok: true,
          message:
            kind === "view"
              ? `CV opened. ${candidate?.name ?? "Candidate"} was notified once.`
              : `CV downloaded. ${candidate?.name ?? "Candidate"} was notified once.`,
        };
      },

      sendMessage: ({ conversationId, jobId, candidateId, companyId, from, body, authorName }) => {
        if (!body.trim()) return { ok: false, message: "Write a message before sending." };
        const state = get();
        const job = state.jobs.find((j) => j.id === jobId);
        const company = state.companies.find((c) => c.id === companyId);
        if (!job || !company) return { ok: false, message: "Conversation context missing." };
        const now = new Date().toISOString();
        let convId = conversationId;
        const existing = conversationId
          ? state.conversations.find((c) => c.id === conversationId)
          : state.conversations.find((c) => c.jobId === jobId && c.candidateId === candidateId);
        if (!existing) {
          convId = uid("conv");
          const conversation: Conversation = {
            id: convId,
            jobId,
            candidateId,
            companyId,
            subject: `${job.title} — conversation`,
            messages: [{ id: uid("msg"), sender: from, authorName, body: body.trim(), at: now, read: false }],
          };
          set((s) => ({ conversations: [conversation, ...s.conversations] }));
        } else {
          convId = existing.id;
          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === existing.id
                ? {
                    ...c,
                    messages: [
                      ...c.messages.map((m) => (from === "employer" && m.sender === "candidate" ? { ...m, read: true } : m)),
                      { id: uid("msg"), sender: from, authorName, body: body.trim(), at: now, read: false },
                    ],
                  }
                : c,
            ),
          }));
        }

        const recipientAudience = from === "employer" ? "candidate" : "employer";
        const recipientId = from === "employer" ? candidateId : companyId;
        set((s) => ({
          notifications: [
            {
              id: uid("not"),
              audience: recipientAudience,
              recipientId,
              title: "New message",
              body: from === "employer" ? `You have a new message about ${job.title}.` : `New message from a candidate about ${job.title}.`,
              at: now,
              read: false,
              href: from === "employer" ? "/candidate/messages" : "/employer/messages",
              kind: "message",
            },
            ...s.notifications,
          ],
          applications:
            from === "employer"
              ? s.applications.map((a) =>
                  a.jobId === jobId && a.candidateId === candidateId
                    ? {
                        ...a,
                        activity: [
                          ...a.activity,
                          { id: uid("act"), type: "message", label: `New message from ${company.name}`, at: now, actor: authorName },
                        ],
                      }
                    : a,
                )
              : s.applications,
        }));
        return { ok: true, message: "Message sent", id: convId };
      },

      markConversationRead: (conversationId, reader) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.sender !== reader ? { ...m, read: true } : m,
                  ),
                }
              : c,
          ),
        })),

      setApplicationStage: (applicationId, stage) => {
        const application = get().applications.find((a) => a.id === applicationId);
        if (!application) return;
        const now = new Date().toISOString();
        set((state) => ({
          applications: state.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  stage,
                  withdrawn: stage === "Withdrawn" ? true : a.withdrawn,
                  activity: [...a.activity, { id: uid("act"), type: "stage", label: `Moved to ${stage}`, at: now, actor: "Recruiter" }],
                }
              : a,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "candidate",
              recipientId: application.candidateId,
              title: `Application moved to ${stage}`,
              body: `Your application for ${get().jobs.find((j) => j.id === application.jobId)?.title} is now ${stage}.`,
              at: now,
              read: false,
              href: `/candidate/applications/${applicationId}`,
              kind: "application",
            },
            ...state.notifications,
          ],
        }));
      },

      addInternalNote: (applicationId, author, body) => {
        if (!body.trim()) return;
        set((state) => ({
          applications: state.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  internalNotes: [
                    { id: uid("note"), author, body: body.trim(), at: new Date().toISOString() },
                    ...a.internalNotes,
                  ],
                }
              : a,
          ),
        }));
      },

      scheduleInterview: (applicationId, slot) => {
        const application = get().applications.find((a) => a.id === applicationId);
        if (!application) return { ok: false, message: "Application not found." };
        const now = new Date().toISOString();
        set((state) => ({
          applications: state.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  stage: "Interview",
                  interview: { id: uid("int"), ...slot, status: "Proposed" },
                  activity: [
                    ...a.activity,
                    { id: uid("act"), type: "stage", label: `Interview proposed for ${slot.date} at ${slot.time}`, at: now, actor: "Recruiter" },
                  ],
                }
              : a,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "candidate",
              recipientId: application.candidateId,
              title: "Interview proposed",
              body: `An interview has been proposed for ${slot.date} at ${slot.time} (${slot.mode}).`,
              at: now,
              read: false,
              href: `/candidate/applications/${applicationId}`,
              kind: "application",
            },
            ...state.notifications,
          ],
        }));
        return { ok: true, message: "Interview proposed and the candidate notified." };
      },

      toggleClientApproval: (applicationId) =>
        set((state) => ({
          applications: state.applications.map((a) =>
            a.id === applicationId ? { ...a, clientApproved: !a.clientApproved } : a,
          ),
        })),

      rateApplication: (applicationId, rating) =>
        set((state) => ({
          applications: state.applications.map((a) => (a.id === applicationId ? { ...a, rating } : a)),
        })),

      saveJob: (job) => {
        const exists = get().jobs.some((j) => j.id === job.id);
        set((state) => ({
          jobs: exists ? state.jobs.map((j) => (j.id === job.id ? job : j)) : [job, ...state.jobs],
        }));
        return { ok: true, message: exists ? "Draft updated" : "Draft created", id: job.id };
      },

      publishJob: ({ jobId, packageId, method, outcome, useCredit }) => {
        const state = get();
        const job = state.jobs.find((j) => j.id === jobId);
        const company = job ? state.companies.find((c) => c.id === job.companyId) : undefined;
        const pkg = state.packages.find((p) => p.id === packageId);
        if (!job || !company || !pkg) return { ok: false, message: "Job, company or package not found." };
        const now = new Date().toISOString();
        const existingPending = state.invoices.find((i) => i.jobId === jobId && i.status === "Pending");

        if (outcome === "failed") {
          const invoice: Invoice = existingPending
            ? {
                ...existingPending,
                status: "Failed",
                method,
                failureReason: "Card declined by issuer (code 51 — insufficient funds)",
              }
            : {
                id: uid("inv"),
                number: `C141-2027-${1000 + state.invoices.length + 1}`,
                jobId,
                companyId: job.companyId,
                packageId,
                subtotal: Math.round(pkg.price / 1.18),
                tax: pkg.price - Math.round(pkg.price / 1.18),
                total: pkg.price,
                status: "Failed",
                method,
                createdAt: now,
                failureReason: "Card declined by issuer (code 51 — insufficient funds)",
              };
          set((s) => ({
            invoices: existingPending
              ? s.invoices.map((i) => (i.id === invoice.id ? invoice : i))
              : [invoice, ...s.invoices],
            jobs: s.jobs.map((j) =>
              j.id === jobId ? { ...j, paymentState: "Failed", publicationState: "Draft" } : j,
            ),
            notifications: [
              {
                id: uid("not"),
                audience: "employer",
                recipientId: job.companyId,
                title: "Payment failed — job kept as draft",
                body: `Your payment of LKR ${pkg.price.toLocaleString()} for ${job.title} failed. Your job details are saved. Retry payment to publish.`,
                at: now,
                read: false,
                href: "/employer/billing",
                kind: "payment",
              },
              ...s.notifications,
            ],
            audit: [
              auditEntry("system", "system", "Payment failed", invoice.number, `${method} declined. Job kept as draft.`),
              ...s.audit,
            ],
          }));
          return { ok: false, message: "Payment failed. Your job is saved as a draft — you can retry without re-entering details." };
        }

        const total = useCredit ? 0 : pkg.price;
        const subtotal = useCredit ? 0 : Math.round(pkg.price / 1.18);
        const invoice: Invoice = existingPending
          ? {
              ...existingPending,
              packageId,
              subtotal,
              tax: total - subtotal,
              total,
              status: "Paid",
              method: useCredit ? "Package credit" : method,
              paidAt: now,
              emailedAt: now,
              failureReason: undefined,
            }
          : {
              id: uid("inv"),
              number: `C141-2027-${1000 + state.invoices.length + 1}`,
              jobId,
              companyId: job.companyId,
              packageId,
              subtotal,
              tax: total - subtotal,
              total,
              status: "Paid",
              method: useCredit ? "Package credit" : method,
              createdAt: now,
              paidAt: now,
              emailedAt: now,
            };

        set((s) => ({
          invoices: existingPending
            ? s.invoices.map((i) => (i.id === invoice.id ? invoice : i))
            : [invoice, ...s.invoices],
          jobs: s.jobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  packageId,
                  paymentState: "Paid",
                  publicationState: "Live",
                  publishedAt: now,
                  closedAt: undefined,
                  usedCredit: Boolean(useCredit),
                }
              : j,
          ),
          companies: s.companies.map((c) => {
            if (c.id !== job.companyId) return c;
            const baseCredits = useCredit ? c.credits.jobPosts : c.credits.jobPosts + pkg.jobCredits;
            const expiryBase = new Date(Math.max(Date.now(), new Date(c.credits.expiresAt).getTime())).getTime();
            return {
              ...c,
              credits: {
                jobPosts: Math.max(0, baseCredits - 1),
                cvDownloads: c.credits.cvDownloads + (useCredit ? 0 : pkg.cvDownloads),
                expiresAt: useCredit
                  ? c.credits.expiresAt
                  : new Date(expiryBase + pkg.validityDays * 86400000).toISOString(),
              },
            };
          }),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: job.companyId,
              title: useCredit ? "Job is now Live" : "Payment received — Job is now Live",
              body: `${job.title} is live on Career141. Invoice ${invoice.number} has been generated and emailed.`,
              at: now,
              read: false,
              href: `/employer/billing/${invoice.id}`,
              kind: "payment",
            },
            ...s.notifications,
          ],
          audit: [
            auditEntry(company.name, "employer", "Job published immediately after payment", job.title, `Invoice ${invoice.number} · LKR ${total.toLocaleString()} · no admin approval.`),
            ...s.audit,
          ],
        }));
        return {
          ok: true,
          message: useCredit
            ? "Job is now Live using your package credit. Invoice generated."
            : "Payment received — Job is now Live. Invoice emailed automatically.",
          id: invoice.id,
        };
      },

      retryPayment: (jobId, method) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        return get().publishJob({ jobId, packageId: job.packageId, method, outcome: "success" });
      },

      duplicateJob: (jobId) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        const id = uid("job");
        const copy: Job = {
          ...JSON.parse(JSON.stringify(job)),
          id,
          title: `${job.title} (copy)`,
          publicationState: "Draft",
          paymentState: "Pending",
          createdAt: new Date().toISOString(),
          publishedAt: undefined,
          views: 0,
          usedCredit: false,
        };
        set((state) => ({ jobs: [copy, ...state.jobs] }));
        return { ok: true, message: "Vacancy duplicated as a draft. Complete checkout to publish.", id };
      },

      setJobPublication: (jobId, stateValue) =>
        set((state) => ({
          jobs: state.jobs.map((j) => (j.id === jobId ? { ...j, publicationState: stateValue } : j)),
        })),

      closeJob: (jobId) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        const now = new Date().toISOString();
        const applicants = get().applications.filter((a) => a.jobId === jobId && !a.withdrawn);
        set((state) => ({
          jobs: state.jobs.map((j) =>
            j.id === jobId ? { ...j, publicationState: "Closed", closedAt: now } : j,
          ),
          notifications: [
            ...applicants.map((a) => ({
              id: uid("not"),
              audience: "candidate" as const,
              recipientId: a.candidateId,
              title: "Vacancy closed",
              body: `This vacancy has closed: ${job.title}. This is separate from an application rejection.`,
              at: now,
              read: false,
              href: `/candidate/applications/${a.id}`,
              kind: "closed" as const,
            })),
            ...state.notifications,
          ],
          audit: [
            auditEntry("Employer", "employer", "Job closed", job.title, `${applicants.length} applicants notified.`),
            ...state.audit,
          ],
        }));
        return { ok: true, message: `Vacancy closed. ${applicants.length} applicants notified.` };
      },

      renewJob: (jobId) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        set((state) => ({
          jobs: state.jobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  publicationState: "Draft",
                  paymentState: "Pending",
                  deadline: daysFromNow(30),
                  closedAt: undefined,
                  refreshCount: (j.refreshCount ?? 0) + 1,
                }
              : j,
          ),
        }));
        return { ok: true, message: "Vacancy prepared for renewal. Complete checkout to relist it.", id: jobId };
      },

      deleteDraftJob: (jobId) =>
        set((state) => ({
          jobs: state.jobs.filter((j) => !(j.id === jobId && j.publicationState === "Draft")),
        })),

      bumpJobViews: (jobId) =>
        set((state) => ({
          jobs: state.jobs.map((j) => (j.id === jobId ? { ...j, views: j.views + 1 } : j)),
        })),

      updateCompany: (companyId, patch) =>
        set((state) => ({
          companies: state.companies.map((c) => (c.id === companyId ? { ...c, ...patch } : c)),
        })),

      inviteTeamMember: (companyId, member) => {
        const company = get().companies.find((c) => c.id === companyId);
        if (!company) return { ok: false, message: "Company not found." };
        if (company.team.some((t) => t.email.toLowerCase() === member.email.toLowerCase())) {
          return { ok: false, message: "This email already has access to the company account." };
        }
        if (!member.name.trim() || !member.email.trim()) return { ok: false, message: "Name and email are required." };
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId ? { ...c, team: [...c.team, { ...member, id: uid("tm") }] } : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: companyId,
              title: "Team invitation sent",
              body: `${member.name} was invited as ${member.role} with ${Object.values(member.permissions).filter(Boolean).length} permissions.`,
              at: new Date().toISOString(),
              read: false,
              href: "/employer/settings",
              kind: "system",
            },
            ...state.notifications,
          ],
        }));
        return { ok: true, message: `Invitation sent to ${member.email}` };
      },

      updateTeamPermissions: (companyId, memberId, permissions) =>
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  team: c.team.map((m) =>
                    m.id === memberId ? { ...m, permissions: { ...m.permissions, ...permissions } } : m,
                  ),
                }
              : c,
          ),
        })),

      removeTeamMember: (companyId, memberId) => {
        const company = get().companies.find((c) => c.id === companyId);
        const member = company?.team.find((m) => m.id === memberId);
        if (!member) return { ok: false, message: "Team member not found." };
        if (member.role === "Owner") return { ok: false, message: "The account owner cannot be removed." };
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId ? { ...c, team: c.team.filter((m) => m.id !== memberId) } : c,
          ),
        }));
        return { ok: true, message: `${member.name} no longer has access.` };
      },

      downloadSearchCv: (companyId, candidateId) => {
        const company = get().companies.find((c) => c.id === companyId);
        const candidate = get().candidates.find((c) => c.id === candidateId);
        if (!company || !candidate) return { ok: false, message: "Record not found." };
        if (company.credits.cvDownloads <= 0) {
          return { ok: false, message: "No CV downloads remaining. Purchase a package to continue." };
        }
        const now = new Date().toISOString();
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? { ...c, credits: { ...c.credits, cvDownloads: c.credits.cvDownloads - 1 } }
              : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "candidate",
              recipientId: candidateId,
              title: "Your CV was downloaded",
              body: `Your CV was downloaded by ${company.name} from candidate search.`,
              at: now,
              read: false,
              href: "/candidate/profile",
              kind: "cv-download",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry(company.name, "employer", "CV downloaded from search", candidate.name, "One download credit consumed; candidate notified."),
            ...state.audit,
          ],
        }));
        return { ok: true, message: `CV downloaded · ${company.credits.cvDownloads - 1} downloads remaining.` };
      },

      saveEmployerSearch: (companyId, name, query) =>
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  savedSearches: [
                    { id: uid("ess"), name, query, createdAt: new Date().toISOString() },
                    ...(c.savedSearches ?? []),
                  ],
                }
              : c,
          ),
        })),

      purchasePackage: (companyId, packageId, method) => {
        const company = get().companies.find((c) => c.id === companyId);
        const pkg = get().packages.find((p) => p.id === packageId);
        if (!company || !pkg) return { ok: false, message: "Company or package not found." };
        const now = new Date().toISOString();
        const subtotal = Math.round(pkg.price / 1.18);
        const invoice: Invoice = {
          id: uid("inv"),
          number: `C141-2027-${1000 + get().invoices.length + 1}`,
          jobId: "account",
          companyId,
          packageId,
          subtotal,
          tax: pkg.price - subtotal,
          total: pkg.price,
          status: "Paid",
          method,
          createdAt: now,
          paidAt: now,
          emailedAt: now,
        };
        const expiryBase = new Date(Math.max(Date.now(), new Date(company.credits.expiresAt).getTime())).getTime();
        set((state) => ({
          invoices: [invoice, ...state.invoices],
          companies: state.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  credits: {
                    jobPosts: c.credits.jobPosts + pkg.jobCredits,
                    cvDownloads: c.credits.cvDownloads + pkg.cvDownloads,
                    expiresAt: new Date(expiryBase + pkg.validityDays * 86400000).toISOString(),
                  },
                }
              : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: companyId,
              title: "Payment received — credits added",
              body: `${pkg.name} purchased. ${pkg.jobCredits} job credit(s) and ${pkg.cvDownloads} CV downloads added. Invoice ${invoice.number} emailed.`,
              at: now,
              read: false,
              href: `/employer/billing/${invoice.id}`,
              kind: "payment",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry(company.name, "employer", "Package purchased", pkg.name, `${invoice.number} · LKR ${pkg.price.toLocaleString()}`),
            ...state.audit,
          ],
        }));
        return { ok: true, message: `Payment received — credits added. Invoice ${invoice.number} emailed.`, id: invoice.id };
      },

      markNotificationsRead: (audience, recipientId) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.audience === audience && n.recipientId === recipientId ? { ...n, read: true } : n,
          ),
        })),

      markNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
        })),

      verifyCompany: (companyId, status, note) => {
        const company = get().companies.find((c) => c.id === companyId);
        if (!company) return { ok: false, message: "Company not found." };
        const verified = status === "Verified";
        const now = new Date().toISOString();
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? {
                  ...c,
                  verificationStatus: status,
                  verified,
                  missingDetails: verified ? [] : c.missingDetails,
                  kycComplete: verified ? true : c.kycComplete,
                }
              : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: companyId,
              title: verified ? "Company verified" : `Verification ${status.toLowerCase()}`,
              body: verified
                ? "Your verified badge is now visible on all live vacancies. Paid postings were never blocked."
                : note ?? "Additional company information is required to complete verification.",
              at: now,
              read: false,
              href: "/employer/company",
              kind: "moderation",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry("Nadeesha Wijeratne", "admin", verified ? "Verified badge granted" : "Verification updated", company.name, note ?? `Status set to ${status}.`),
            ...state.audit,
          ],
        }));
        return { ok: true, message: verified ? "Verified badge granted. Employer notified." : "Verification status updated." };
      },

      requestCompanyDetails: (companyId, note) => {
        const company = get().companies.find((c) => c.id === companyId);
        if (!company) return { ok: false, message: "Company not found." };
        set((state) => ({
          companies: state.companies.map((c) =>
            c.id === companyId
              ? { ...c, verificationStatus: "Pending verification", missingDetails: [...new Set([...c.missingDetails, note])] }
              : c,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: companyId,
              title: "Company details requested",
              body: note,
              at: new Date().toISOString(),
              read: false,
              href: "/employer/company",
              kind: "moderation",
            },
            ...state.notifications,
          ],
          audit: [auditEntry("Nadeesha Wijeratne", "admin", "Requested company details", company.name, note), ...state.audit],
        }));
        return { ok: true, message: "Request sent to the employer." };
      },

      moderateJob: ({ jobId, reportId, action, message }) => {
        const job = get().jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, message: "Job not found." };
        const company = get().companies.find((c) => c.id === job.companyId);
        const now = new Date().toISOString();
        const nextState: PublicationState | undefined =
          action === "remove" ? "Closed" : action === "edits" ? "Paused" : job.publicationState;
        set((state) => ({
          jobs: state.jobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  publicationState: nextState ?? j.publicationState,
                  closedAt: action === "remove" ? now : j.closedAt,
                }
              : j,
          ),
          jobReports: state.jobReports.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  status: action === "remove" ? "Removed" : action === "edits" ? "Edits requested" : "Resolved",
                  resolution: message,
                }
              : r,
          ),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: job.companyId,
              title:
                action === "remove"
                  ? "Job removed after moderation review"
                  : action === "edits"
                    ? "Job paused — edits requested"
                    : "Report reviewed — job stays live",
              body: `Moderation decision for ${job.title}: ${message}`,
              at: now,
              read: false,
              href: "/employer/jobs",
              kind: "moderation",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry(
              "Nadeesha Wijeratne",
              "admin",
              action === "remove" ? "Job removed" : action === "edits" ? "Edits requested" : "Report dismissed",
              `${job.title} · ${company?.name ?? ""}`,
              message,
            ),
            ...state.audit,
          ],
        }));
        return {
          ok: true,
          message:
            action === "remove"
              ? "Job removed and the employer notified with an explanation."
              : action === "edits"
                ? "Job paused and edits requested from the employer."
                : "Report resolved — job stays live.",
        };
      },

      resolveInvoice: (invoiceId, action) => {
        const invoice = get().invoices.find((i) => i.id === invoiceId);
        if (!invoice) return { ok: false, message: "Invoice not found." };
        const job = get().jobs.find((j) => j.id === invoice.jobId);
        const pkg = get().packages.find((p) => p.id === invoice.packageId);
        const now = new Date().toISOString();
        if (action === "refund") {
          set((state) => ({
            invoices: state.invoices.map((i) =>
              i.id === invoiceId ? { ...i, status: "Refunded", refundedAt: now } : i,
            ),
            notifications: [
              {
                id: uid("not"),
                audience: "employer",
                recipientId: invoice.companyId,
                title: "Refund issued",
                body: `Invoice ${invoice.number} has been refunded in full (LKR ${invoice.total.toLocaleString()}).`,
                at: now,
                read: false,
                href: `/employer/billing/${invoice.id}`,
                kind: "payment",
              },
              ...state.notifications,
            ],
            audit: [auditEntry("Rohan de Silva", "admin", "Refund issued", invoice.number, `LKR ${invoice.total.toLocaleString()} refunded.`), ...state.audit],
          }));
          return { ok: true, message: "Refund recorded and the employer notified." };
        }
        set((state) => ({
          invoices: state.invoices.map((i) =>
            i.id === invoiceId ? { ...i, status: "Paid", paidAt: now, emailedAt: now, failureReason: undefined } : i,
          ),
          jobs: state.jobs.map((j) =>
            j.id === invoice.jobId
              ? { ...j, paymentState: "Paid", publicationState: "Live", publishedAt: now, closedAt: undefined }
              : j,
          ),
          companies: state.companies.map((c) => {
            if (c.id !== invoice.companyId) return c;
            const granted = pkg
              ? {
                  jobPosts: Math.max(0, c.credits.jobPosts + pkg.jobCredits - 1),
                  cvDownloads: c.credits.cvDownloads + pkg.cvDownloads,
                  expiresAt: new Date(Date.now() + pkg.validityDays * 86400000).toISOString(),
                }
              : c.credits;
            return { ...c, credits: granted };
          }),
          notifications: [
            {
              id: uid("not"),
              audience: "employer",
              recipientId: invoice.companyId,
              title: "Payment reconciled — job is live",
              body: `${job?.title ?? "Your job"} is now live. No further payment is required.`,
              at: now,
              read: false,
              href: `/employer/billing/${invoice.id}`,
              kind: "payment",
            },
            ...state.notifications,
          ],
          audit: [
            auditEntry("Rohan de Silva", "admin", "Payment reconciled", invoice.number, "Package and credit allocation corrected; job published without re-charge."),
            ...state.audit,
          ],
        }));
        return { ok: true, message: "Payment reconciled, credits allocated and job published." };
      },

      savePackage: (pkg) => {
        const exists = get().packages.some((p) => p.id === pkg.id);
        set((state) => ({
          packages: exists ? state.packages.map((p) => (p.id === pkg.id ? pkg : p)) : [...state.packages, pkg],
          audit: [auditEntry("Nadeesha Wijeratne", "admin", "Package saved", pkg.name, `LKR ${pkg.price.toLocaleString()} · ${pkg.jobCredits} jobs · ${pkg.cvDownloads} CVs.`), ...state.audit],
        }));
        return { ok: true, message: "Package saved. New prices apply to new purchases." };
      },

      resolveCvConflict: (conflictId, decision) => {
        const conflict = get().cvConflicts.find((c) => c.id === conflictId);
        if (!conflict) return;
        const now = new Date().toISOString();
        set((state) => ({
          cvConflicts: state.cvConflicts.map((c) =>
            c.id === conflictId
              ? {
                  ...c,
                  status: "Resolved",
                  history: [
                    ...c.history,
                    { at: now, note: decision === "accept" ? `Accepted proposed value: ${c.proposedValue}` : `Kept existing value: ${c.existingValue}` },
                  ],
                }
              : c,
          ),
          candidates: state.candidates.map((cand) => {
            if (cand.id !== conflict.candidateId || decision !== "accept") return cand;
            if (conflict.field === "Phone number") return { ...cand, phone: conflict.proposedValue };
            return cand;
          }),
          audit: [
            auditEntry(
              "Priyanka Alwis",
              "admin",
              "CV identity conflict resolved",
              conflict.candidateName,
              decision === "accept" ? `Accepted ${conflict.proposedValue}; source retained.` : `Kept ${conflict.existingValue}; source retained.`,
            ),
            ...state.audit,
          ],
        }));
      },

      updateTicket: (ticketId, patch) => {
        const ticket = get().tickets.find((t) => t.id === ticketId);
        if (!ticket) return { ok: false, message: "Ticket not found." };
        set((state) => ({
          tickets: state.tickets.map((t) => (t.id === ticketId ? { ...t, ...patch } : t)),
          audit: [auditEntry("Support team", "admin", "Support ticket updated", ticket.subject, patch.status ?? "Updated."), ...state.audit],
        }));
        return { ok: true, message: "Ticket updated." };
      },

      addTicketReply: (ticketId, author, body) => {
        if (!body.trim()) return;
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: t.status === "Open" ? "In progress" : t.status,
                  messages: [...t.messages, { id: uid("tmsg"), author, body: body.trim(), at: new Date().toISOString() }],
                }
              : t,
          ),
        }));
      },

      updateAdminRole: (roleId, patch) =>
        set((state) => ({
          adminRoles: state.adminRoles.map((r) => (r.id === roleId ? { ...r, ...patch } : r)),
        })),

      addAdminRole: (role) => {
        if (get().adminRoles.some((r) => r.email.toLowerCase() === role.email.toLowerCase())) {
          return { ok: false, message: "A staff account already uses this email." };
        }
        set((state) => ({
          adminRoles: [...state.adminRoles, role],
          audit: [auditEntry("Nadeesha Wijeratne", "admin", "Staff access granted", role.email, `${role.role} permissions assigned.`), ...state.audit],
        }));
        return { ok: true, message: `${role.name} added as ${role.role}.` };
      },

      logAdminAction: (action, target, detail) =>
        set((state) => ({
          audit: [auditEntry("Nadeesha Wijeratne", "admin", action, target, detail), ...state.audit],
        })),

      resetDemo: () => {
        const fresh = createSeed();
        set({ ...fresh, phase: 1, country: "LK", theme: "light", session: defaultSession });
      },
    }),
    {
      name: "career141-demo-v1",
      version: 1,
    },
  ),
);

export function useCandidateMatch(job: Job | undefined, candidate: Candidate | undefined): MatchResult | null {
  if (!job || !candidate) return null;
  return matchCandidateToJob(job, candidate);
}

export function matchSnapshot(
  job: Job,
  profile: { skills: string[]; yearsExperience: number; education: string },
) {
  return matchProfile(job, profile);
}
