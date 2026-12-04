import type { Candidate, Job, MatchResult, MatchRow, MatchStatus } from "@/types";

interface ProfileLike {
  skills: string[];
  yearsExperience: number;
  education: string;
  headline?: string;
}

function relatedSkill(skill: string, skills: string[]) {
  const target = skill.toLowerCase();
  const tokens = target.split(/[\s/&-]+/).filter((t) => t.length > 2);
  return skills.find((s) => {
    const ls = s.toLowerCase();
    if (ls.includes(target) || target.includes(ls)) return true;
    return tokens.some((t) => ls.includes(t));
  });
}

export function matchProfile(job: Job, profile: ProfileLike): MatchResult {
  const rows: MatchRow[] = [];
  const skills = profile.skills ?? [];

  job.requiredSkills.forEach((skill) => {
    const exact = skills.find((s) => s.toLowerCase() === skill.toLowerCase());
    const related = exact ? undefined : relatedSkill(skill, skills);
    const status: MatchStatus = exact ? "Meets" : related ? "Relevant evidence" : "Unknown";
    rows.push({
      id: `req-${skill}`,
      requirement: skill,
      type: "Required",
      evidence: exact
        ? `${skill} listed in profile skills`
        : related
          ? `${related} recorded in profile — related to ${skill}`
          : "No supporting information provided",
      citation: exact || related ? "Profile · Skills" : "—",
      status,
    });
  });

  job.preferredSkills.forEach((skill) => {
    const exact = skills.find((s) => s.toLowerCase() === skill.toLowerCase());
    const related = exact ? undefined : relatedSkill(skill, skills);
    const status: MatchStatus = exact ? "Meets" : related ? "Relevant evidence" : "Unknown";
    rows.push({
      id: `pref-${skill}`,
      requirement: skill,
      type: "Preferred",
      evidence: exact
        ? `${skill} listed in profile skills`
        : related
          ? `${related} recorded in profile — related to ${skill}`
          : "No supporting information provided",
      citation: exact || related ? "Profile · Skills" : "—",
      status,
    });
  });

  const years = profile.yearsExperience ?? 0;
  let expStatus: MatchStatus = "Unknown";
  let expEvidence = "Experience not stated";
  if (job.experience.mode === "minimum") {
    if (years >= job.experience.min) expStatus = "Meets";
    else if (years >= job.experience.min - 1) expStatus = "Relevant evidence";
    else expStatus = "Below requirement";
    expEvidence = `${years} years recorded against ${job.experience.min}+ required`;
  } else if (job.experience.mode === "range") {
    const max = job.experience.max ?? job.experience.min + 3;
    if (years >= job.experience.min && years <= max) expStatus = "Meets";
    else if (years < job.experience.min) expStatus = "Below requirement";
    else expStatus = "Relevant evidence";
    expEvidence = `${years} years recorded against ${job.experience.min}–${max} years`;
  } else {
    if (years === job.experience.min) expStatus = "Meets";
    else if (Math.abs(years - job.experience.min) <= 1) expStatus = "Relevant evidence";
    else expStatus = years < job.experience.min ? "Below requirement" : "Relevant evidence";
    expEvidence = `${years} years recorded against ${job.experience.min} years required`;
  }
  rows.push({
    id: "experience",
    requirement: `${job.experience.min}${job.experience.mode === "minimum" ? "+" : ""} years ${
      job.jobFunction.split(" ")[0]
    } experience`,
    type: "Required",
    evidence: expEvidence,
    citation: "Profile · Experience",
    status: expStatus,
  });

  const edu = profile.education ?? "";
  const eduTokens = job.education
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 3);
  const eduMatch = eduTokens.some((token) => edu.toLowerCase().includes(token));
  rows.push({
    id: "education",
    requirement: job.education,
    type: "Preferred",
    evidence: edu ? `${edu} recorded in profile` : "No education details provided",
    citation: edu ? "Profile · Education" : "—",
    status: eduMatch ? "Meets" : edu ? "Relevant evidence" : "Unknown",
  });

  const weight = (row: MatchRow) => (row.type === "Required" ? 2 : 1);
  const value = (status: MatchStatus) =>
    status === "Meets" ? 1 : status === "Relevant evidence" ? 0.6 : status === "Unknown" ? 0.15 : 0;
  const totalWeight = rows.reduce((sum, r) => sum + weight(r), 0);
  const earned = rows.reduce((sum, r) => sum + weight(r) * value(r.status), 0);
  const score = totalWeight ? Math.round((earned / totalWeight) * 100) : 0;

  return {
    score,
    rows,
    meets: rows.filter((r) => r.status === "Meets").length,
    gaps: rows.filter((r) => r.status === "Below requirement").length,
    unknowns: rows.filter((r) => r.status === "Unknown").length,
  };
}

export function matchCandidateToJob(job: Job, candidate: Candidate): MatchResult {
  return matchProfile(job, {
    skills: candidate.skills,
    yearsExperience: candidate.yearsExperience,
    education: candidate.education.map((e) => e.qualification).join(", "),
    headline: candidate.headline,
  });
}

export function matchApplication(job: Job, profile: { skills: string[]; yearsExperience: number; education: string }) {
  return matchProfile(job, profile);
}
