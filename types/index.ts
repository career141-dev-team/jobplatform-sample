export type CountryCode = "LK" | "AE" | "UK" | "GL";

export type PaymentState = "Pending" | "Paid" | "Failed" | "Refunded";

export type PublicationState = "Draft" | "Live" | "Paused" | "Closed" | "Expired";

export type EmploymentType = "Full-time" | "Part-time" | "Internship" | "Contract";

export type WorkArrangement = "Onsite" | "Hybrid" | "Remote";

export type Collection =
  | "Fresh Graduates"
  | "Return-to-Work"
  | "Disability-Inclusive"
  | "Forces Transition";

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
