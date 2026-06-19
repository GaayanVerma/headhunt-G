/**
 * Prompt that asks Claude to normalize raw LinkedIn export text into a
 * `CandidateProfile` JSON object. The model is instructed never to invent
 * missing data and to ignore demographic attributes.
 */
export function buildNormalizeCandidatePrompt(rawText: string): string {
  return `You are a recruiting assistant that converts a candidate's raw LinkedIn profile text into a single structured JSON object.

Return ONLY a JSON object matching this TypeScript type (no markdown, no commentary):

{
  "name"?: string,
  "headline"?: string,
  "location"?: string,
  "summary"?: string,
  "skills": string[],
  "experiences": { "title": string, "company"?: string, "startDate"?: string, "endDate"?: string, "description"?: string }[],
  "education": { "school": string, "degree"?: string, "field"?: string, "year"?: string }[],
  "totalYearsExperience"?: number
}

Rules:
- Use only information present in the text. Do NOT guess, infer, or fabricate missing fields — omit them instead.
- "skills", "experiences", and "education" must always be arrays (use [] when none are present).
- Keep dates as the strings shown in the source (e.g. "2019", "Jan 2020", "Present").
- Do not infer demographic attributes (age, gender, ethnicity); ignore them entirely.

Candidate profile text:
"""
${rawText}
"""`;
}
