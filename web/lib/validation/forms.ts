import { z } from "zod";

/** Body schema for POST /api/roles. */
export const createRoleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  rawJd: z
    .string()
    .trim()
    .min(10, "Paste at least a few lines of the job description")
    .max(50_000, "Job description is too long (50k character limit)"),
});

export type CreateRoleDto = z.infer<typeof createRoleSchema>;

/** Pasted candidate text (the textarea fallback to PDF upload). */
export const candidateTextSchema = z
  .string()
  .trim()
  .min(1, "Paste the candidate's profile text")
  .max(50_000, "Profile text is too long (50k character limit)");

/** Vercel serverless body limit is 4.5 MB; LinkedIn PDFs are well under this. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
