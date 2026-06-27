import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { awsCredentials } from "@/lib/aws-credentials";
import { env } from "@/lib/env";

/**
 * Résumé storage on a private S3 bucket. Credentials come from the same Vercel
 * OIDC role as the RDS Data API client (`awsCredentials()`); locally they fall
 * back to the default AWS provider chain. Objects are never public — reads go
 * through short-lived presigned GET URLs issued by an org-scoped app route.
 */
const PRESIGN_TTL_SECONDS = 300; // 5 min

function client(): S3Client {
  return new S3Client({ region: env.AWS_REGION, credentials: awsCredentials() });
}

function bucket(): string {
  if (!env.RESUME_BUCKET) {
    throw new Error("RESUME_BUCKET is not configured — résumé storage is unavailable.");
  }
  return env.RESUME_BUCKET;
}

/** Deterministic object key: one résumé per candidate, partitioned by tenant. */
export function resumeKey(orgId: string, candidateId: string): string {
  return `resumes/${orgId}/${candidateId}.pdf`;
}

/** Upload a résumé PDF and return its object key. */
export async function putResume(opts: {
  orgId: string;
  candidateId: string;
  body: Buffer;
  contentType?: string;
}): Promise<string> {
  const key = resumeKey(opts.orgId, opts.candidateId);
  await client().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: opts.body,
      ContentType: opts.contentType ?? "application/pdf",
    }),
  );
  return key;
}

/** A short-lived presigned GET URL — `inline` for preview, `attachment` for download. */
export async function presignResumeUrl(
  key: string,
  opts: { download?: boolean; filename?: string } = {},
): Promise<string> {
  const safeName = opts.filename?.replace(/[\r\n"]/g, "");
  const disposition = opts.download
    ? `attachment${safeName ? `; filename="${safeName}"` : ""}`
    : "inline";
  const command = new GetObjectCommand({
    Bucket: bucket(),
    Key: key,
    ResponseContentDisposition: disposition,
    ResponseContentType: "application/pdf",
  });
  return getSignedUrl(client(), command, { expiresIn: PRESIGN_TTL_SECONDS });
}
