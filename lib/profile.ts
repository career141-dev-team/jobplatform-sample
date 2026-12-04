import type { Candidate } from "@/types";

export function profileCompletion(candidate: Candidate) {
  const checks = [
    { label: "Full name", done: Boolean(candidate.name) },
    { label: "Professional headline", done: Boolean(candidate.headline) },
    { label: "Summary", done: candidate.summary.length > 40 },
    { label: "Contact number", done: Boolean(candidate.phone) },
    { label: "At least 3 skills", done: candidate.skills.length >= 3 },
    { label: "Work experience", done: candidate.experience.length > 0 },
    { label: "Education", done: candidate.education.length > 0 },
    { label: "CV uploaded", done: candidate.cvFiles.length > 0 },
    { label: "Job preferences", done: candidate.expectedSalary > 0 },
  ];
  const done = checks.filter((c) => c.done).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.done).map((c) => c.label),
    done,
    total: checks.length,
  };
}

export function reviewDue(candidate: Candidate) {
  const updated = new Date(candidate.profileUpdatedAt).getTime();
  return Date.now() - updated > 180 * 86400000;
}
