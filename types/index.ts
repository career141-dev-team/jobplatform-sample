export type CountryCode = "LK" | "AE" | "UK" | "GL";

export type Role = "guest" | "candidate" | "employer" | "admin";

export type PaymentState = "Pending" | "Paid" | "Failed" | "Refunded";

export type PublicationState = "Draft" | "Live" | "Paused" | "Closed" | "Expired";

export type EmploymentType = "Full-time" | "Part-time" | "Internship" | "Contract";

export type WorkArrangement = "Onsite" | "Hybrid" | "Remote";

export type Collection =
  | "Fresh Graduates"
  | "Return-to-Work"
  | "Disability-Inclusive"
  | "Forces Transition";

export type MatchStatus = "Meets" | "Relevant evidence" | "Unknown" | "Below requirement";

export type PipelineStage =
  | "Application Received"
  | "Screening"
  | "Shortlisted"
  | "Interview"
  | "Decision"
  | "Offer"
  | "Hired"
  | "Rejected"
  | "Withdrawn"
  | "On Hold";

export type VerificationStatus = "Verified" | "Pending verification" | "Unverified" | "Revoked";

export interface ExperienceRange {
  mode: "exact" | "minimum" | "range";
  min: number;
  max?: number;
}

export interface ScreeningQuestion {
  id: string;
  question: string;
  required: boolean;
  type: "text" | "yesno" | "select";
  options?: string[];
}

export interface JobArtwork {
  gradient: string;
  tagline: string;
  accent: string;
}

export interface JobLocation {
  country: CountryCode;
  province: string;
  district: string;
  city: string;
  islandWide: boolean;
}

export interface Job {
  id: string;
  title: string;
  companyId: string;
  jobFunction: string;
  industry: string;
  location: JobLocation;
  workArrangement: WorkArrangement;
  employmentType: EmploymentType;
  headcount: number;
  deadline: string;
  experience: ExperienceRange;
  requiredSkills: string[];
  preferredSkills: string[];
  education: string;
  salary: { min: number; max: number; period: "month" | "year" };
  benefits: string[];
  description: string;
  responsibilities: string[];
  artwork?: JobArtwork;
  collections: Collection[];
  applicationMode: "cv" | "questions" | "both";
  questions: ScreeningQuestion[];
  notificationRecipients: string[];
  externalApplyUrl?: string;
  externalApplyLabel?: string;
  paymentState: PaymentState;
  publicationState: PublicationState;
  packageId: string;
  usedCredit: boolean;
  campaignId?: string;
  campaignName?: string;
  createdAt: string;
  publishedAt?: string;
  closedAt?: string;
  views: number;
  featured?: boolean;
  refreshCount?: number;
}

export interface CVContent {
  headline: string;
  summary: string;
  skills: string[];
  yearsExperience: number;
  education: string;
  experience: {
    title: string;
    company: string;
    period: string;
    description: string;
  }[];
}

export interface CVFile {
  id: string;
  label: string;
  fileName: string;
  updatedAt: string;
  content: CVContent;
}

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  createdAt: string;
  filterCount: number;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Recruiter" | "Coordinator";
  permissions: {
    postJobs: boolean;
    viewCVs: boolean;
    downloadCVs: boolean;
    message: boolean;
    manageBilling: boolean;
  };
}

export interface Company {
  id: string;
  name: string;
  initials: string;
  logoColor: string;
  industry: string;
  verified: boolean;
  verificationStatus: VerificationStatus;
  about: string;
  website: string;
  locations: string[];
  contactName: string;
  workEmail: string;
  phone: string;
  registrationNo: string;
  hiringCountry: CountryCode;
  createdAt: string;
  kycComplete: boolean;
  missingDetails: string[];
  team: TeamMember[];
  credits: { jobPosts: number; cvDownloads: number; expiresAt: string };
  savedSearches?: { id: string; name: string; query: string; createdAt: string }[];
  phase2ClientApproval?: boolean;
}

export interface CandidateExperience {
  id: string;
  title: string;
  company: string;
  period: string;
  description: string;
}

export interface CandidateEducation {
  id: string;
  qualification: string;
  institution: string;
  year: string;
}

export interface JobAlertSettings {
  frequency: "Daily" | "Weekly" | "Fortnightly" | "Off";
  email: boolean;
  inApp: boolean;
  paused: boolean;
  keywords: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  headline: string;
  summary: string;
  city: string;
  district: string;
  country: CountryCode;
  skills: string[];
  experience: CandidateExperience[];
  education: CandidateEducation[];
  languages: string[];
  yearsExperience: number;
  availability: string;
  workPreference: WorkArrangement;
  expectedSalary: number;
  visibility: "Searchable" | "Private";
  cvFiles: CVFile[];
  defaultCvId: string;
  savedJobIds: string[];
  savedSearches: SavedSearch[];
  followedCompanyIds: string[];
  alerts: JobAlertSettings;
  profileUpdatedAt: string;
  reminderDismissed: boolean;
  extractionPending: boolean;
  collectionFlags: Collection[];
}

export interface ApplicationAnswer {
  questionId: string;
  question: string;
  answer: string;
  required: boolean;
}

export interface ApplicationSnapshot {
  cvLabel: string;
  cvFileName: string;
  cv: CVContent;
  answers: ApplicationAnswer[];
  contact: { name: string; email: string; phone: string };
  submittedAt: string;
}

export interface ApplicationActivity {
  id: string;
  type:
    | "submitted"
    | "cv-view"
    | "cv-download"
    | "message"
    | "closed"
    | "stage"
    | "note"
    | "withdrawn";
  label: string;
  at: string;
  actor?: string;
}

export interface InterviewSlot {
  id: string;
  date: string;
  time: string;
  mode: "Video" | "Phone" | "Onsite";
  location: string;
  notes?: string;
  status: "Proposed" | "Confirmed" | "Completed" | "Cancelled";
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  companyId: string;
  submittedAt: string;
  stage: PipelineStage;
  snapshot: ApplicationSnapshot;
  activity: ApplicationActivity[];
  cvViewed: boolean;
  cvDownloaded: boolean;
  firstViewNotified: boolean;
  firstDownloadNotified: boolean;
  internalNotes: { id: string; author: string; body: string; at: string }[];
  rating?: number;
  interview?: InterviewSlot;
  clientApproved?: boolean;
  withdrawn?: boolean;
  source: "Career141 search" | "Recommended" | "Company page" | "Direct";
}

export interface ApplicationDraft {
  id: string;
  jobId: string;
  candidateId: string;
  step: number;
  cvId: string;
  answers: Record<string, string>;
  contact: { name: string; email: string; phone: string };
  updatedAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  jobId: string;
  companyId: string;
  packageId: string;
  subtotal: number;
  tax: number;
  total: number;
  status: PaymentState;
  method: string;
  createdAt: string;
  paidAt?: string;
  emailedAt?: string;
  refundedAt?: string;
  failureReason?: string;
}

export interface Message {
  id: string;
  sender: "candidate" | "employer";
  authorName: string;
  body: string;
  at: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  jobId: string;
  candidateId: string;
  companyId: string;
  subject: string;
  messages: Message[];
}

export interface AppNotification {
  id: string;
  audience: "candidate" | "employer" | "admin";
  recipientId: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
  kind: "application" | "cv-view" | "cv-download" | "message" | "closed" | "payment" | "moderation" | "system";
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  role: Role | "system";
  action: string;
  target: string;
  detail: string;
}

export interface Package {
  id: string;
  name: string;
  price: number;
  jobCredits: number;
  cvDownloads: number;
  validityDays: number;
  featured: boolean;
  active: boolean;
  description: string;
}

export interface JobReport {
  id: string;
  jobId: string;
  candidateId: string;
  reason: string;
  detail: string;
  at: string;
  status: "Open" | "Resolved" | "Removed" | "Edits requested";
  resolution?: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  requester: string;
  companyId?: string;
  category: "Billing" | "Account" | "Job posting" | "Candidate data" | "Technical";
  priority: "Low" | "Medium" | "High";
  status: "Open" | "In progress" | "Resolved";
  assignedTo?: string;
  createdAt: string;
  messages: { id: string; author: string; body: string; at: string }[];
  resolution?: string;
}

export interface CVConflict {
  id: string;
  candidateId: string;
  candidateName: string;
  field: string;
  existingValue: string;
  proposedValue: string;
  source: string;
  detectedAt: string;
  status: "Open" | "Resolved";
  history: { at: string; note: string }[];
}

export interface AdminRole {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Finance" | "Moderation" | "Support";
  permissions: {
    verifyCompanies: boolean;
    moderateJobs: boolean;
    candidateData: boolean;
    finance: boolean;
    packages: boolean;
    support: boolean;
    accessControl: boolean;
  };
}

export interface Session {
  role: Role;
  candidateId?: string;
  companyId?: string;
  employerMemberId?: string;
  adminId?: string;
  adminTwoFactorPassed?: boolean;
}

export interface MatchRow {
  id: string;
  requirement: string;
  type: "Required" | "Preferred";
  evidence: string;
  citation: string;
  status: MatchStatus;
}

export interface MatchResult {
  score: number;
  rows: MatchRow[];
  meets: number;
  gaps: number;
  unknowns: number;
}
