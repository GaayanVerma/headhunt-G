/**
 * Prompt that asks Claude to convert a free-text job description into a
 * `RoleRequirements` JSON object, without inventing requirements that are not
 * stated in the description.
 */
export function buildStructureRolePrompt(rawJd: string): string {
  return `You are a recruiting assistant that converts a free-text job description into a single structured JSON object.

Return ONLY a JSON object matching this TypeScript type (no markdown, no commentary):

{
  "title": string,
  "seniority"?: string,
  "mustHaveSkills": string[],
  "niceToHaveSkills": string[],
  "minYearsExperience"?: number,
  "domains": string[],
  "responsibilities": string[],
  "location"?: string
}

Rules:
- "title" is required — use the role title from the job description.
- Use only information present in the description. Do NOT fabricate requirements that are not stated.
- "mustHaveSkills", "niceToHaveSkills", "domains", and "responsibilities" must always be arrays (use [] when none apply).
- "minYearsExperience" must be a whole number of years if a minimum is stated; otherwise omit it.

Job description:
"""
${rawJd}
"""`;
}
