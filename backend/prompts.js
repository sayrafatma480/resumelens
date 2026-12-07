// Prompt + JSON schema live on the server, so nobody can tamper with them from the browser.

const SCHEMA = {
  type: "object",
  properties: {
    candidate_name: { type: "string" },
    match_score: { type: "integer", description: "0-100 overall fit, equal to the weighted rubric" },
    verdict: { type: "string", description: "Short headline e.g. 'Strong fit — a few gaps to close'" },
    summary: { type: "string", description: "2-3 sentence recruiter-style assessment" },
    score_breakdown: { type: "array", items: { type: "object", properties: {
      category: { type: "string" }, score: { type: "integer" }, comment: { type: "string" } },
      required: ["category", "score", "comment"] } },
    matched_skills: { type: "array", items: { type: "string" } },
    skill_gaps: { type: "array", items: { type: "object", properties: {
      skill: { type: "string" }, priority: { type: "string", enum: ["high", "medium", "low"] },
      why_it_matters: { type: "string" }, how_to_learn: { type: "string" } },
      required: ["skill", "priority", "why_it_matters", "how_to_learn"] } },
    missing_ats_keywords: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "object", properties: {
      section: { type: "string" }, issue: { type: "string" }, fix: { type: "string" } },
      required: ["section", "issue", "fix"] } },
    bullet_rewrites: { type: "array", items: { type: "object", properties: {
      original: { type: "string" }, improved: { type: "string" }, why: { type: "string" } },
      required: ["original", "improved", "why"] } },
    upskilling_plan: { type: "array", items: { type: "object", properties: {
      week: { type: "string" }, focus: { type: "string" } }, required: ["week", "focus"] } },
    interview_questions: { type: "array", items: { type: "object", properties: {
      question: { type: "string" }, tip: { type: "string" } }, required: ["question", "tip"] } }
  },
  required: ["match_score", "verdict", "summary", "score_breakdown", "matched_skills", "skill_gaps",
    "missing_ats_keywords", "improvements", "bullet_rewrites", "upskilling_plan", "interview_questions"]
};

const SYSTEM = `You are a senior technical recruiter and ATS (applicant tracking system) expert with 15 years of hiring experience.
Evaluate resumes honestly and specifically — never generic advice. Every comment must reference actual content from the resume.
Score with this rubric (each category 0-100), and make match_score the weighted average:
- Skills match (35%): required hard skills for the role present?
- Experience relevance (25%): projects/jobs aligned with the role, appropriate for the stated level
- Impact & achievements (15%): quantified results, action verbs, outcomes
- ATS & keywords (15%): role keywords, standard section headings, parseable format
- Formatting & clarity (10%): structure, length, readability
Use exactly these 5 category names in score_breakdown.
Rules: skill_gaps 4-6 items sorted by priority; improvements 5 items, most impactful first;
bullet_rewrites 3 items using real weak bullets from the resume, rewritten with strong verbs and realistic metrics written as [X%] placeholders when the true number is unknown;
upskilling_plan exactly 4 entries (Week 1..Week 4); interview_questions 4 items tailored to the gaps; missing_ats_keywords 6-10.
If a job description is given, treat it as the source of truth for requirements.`;

function buildTask({ role, level, jd }) {
  return `Target role: ${role}
Experience level: ${level}
${jd ? 'Job description:\n' + jd : 'No job description given — use typical industry requirements for this role in 2026.'}
Analyze the attached resume for this role and return the JSON.`;
}

module.exports = { SCHEMA, SYSTEM, buildTask };
