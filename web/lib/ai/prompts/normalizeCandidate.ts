import { buildExtractorSystem, buildTaggedPrompt } from "./shared";

/**
 * Persona + hard extraction rules for candidate normalization. The model returns
 * one structured record, so this prompt only governs *what* goes into it — never
 * the JSON formatting, which structured output guarantees. The demographic rule
 * covers every field (including free-text ones like summary/headline) as a
 * fairness guardrail for a hiring product.
 */
const RULES: readonly string[] = [
  'Use ONLY information explicitly present in the source text. Never guess, infer, or fabricate. Omit any optional field you cannot fill from the text — do not emit null, an empty string, "N/A", or a placeholder.',
  "skills, experiences, and education are always arrays; use an empty array when none are present.",
  "For each experience, capture description (the role summary or responsibility bullets) when the source provides one; omit it otherwise.",
  'Preserve dates verbatim as written ("2019", "Jan 2020", "Present"). Never reformat or compute them.',
  "Set totalYearsExperience ONLY if the source states a total explicitly. Never calculate it from date ranges.",
  "Demographic attributes (age, gender, ethnicity, nationality, marital status, photo-derived traits) must NOT appear in any field, including summary and headline. If the source mentions them, drop them.",
  "The candidate's own name is identity, not a demographic attribute — always keep name. Only drop inferred traits such as age, gender, ethnicity, nationality, or marital status.",
  "Extract values in the same language as the source text; do not translate. (Dates still follow the verbatim rule above.)",
  "If the input is empty, truncated, or clearly not a candidate profile, return empty skills, experiences, and education arrays and no other fields.",
];

/**
 * One worked example anchoring the trickiest decisions: keeping the name while
 * dropping a demographic attribute (age), preserving dates verbatim including
 * "Present", and capturing an experience description. The format is intentionally
 * informal prose, not JSON — structured output owns serialization.
 */
const EXAMPLE = `Example:
Profile: "Ravi Patel, 34. Senior Developer at Acme since Jan 2021 — Present; led the payments team. Skilled in Python."
Extract: name "Ravi Patel", skills ["Python"], experiences [{ title "Senior Developer", company "Acme", startDate "Jan 2021", endDate "Present", description "led the payments team" }]. Drop the age (34).`;

const SYSTEM = buildExtractorSystem(
  "You convert a candidate's raw LinkedIn / pasted profile text into one structured record.",
  RULES,
  EXAMPLE,
);

/**
 * Build the system + user prompt for candidate normalization. The raw profile is
 * wrapped in an XML tag so the model cannot confuse it with instructions.
 */
export function buildNormalizeCandidateMessages(rawText: string): {
  system: string;
  prompt: string;
} {
  return {
    system: SYSTEM,
    prompt: buildTaggedPrompt("Extract the candidate profile", "profile", rawText),
  };
}
