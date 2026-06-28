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

/** Deterministic object key: one photo per candidate, partitioned by tenant.
 *  No extension — the stored Content-Type carries the format. */
export function photoKey(orgId: string, candidateId: string): string {
  return `photos/${orgId}/${candidateId}`;
}

/** Upload a candidate photo and return its object key. Stores the image's
 *  Content-Type so presigned reads serve it back with the right type. */
export async function putPhoto(opts: {
  orgId: string;
  candidateId: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  const key = photoKey(opts.orgId, opts.candidateId);
  await client().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: opts.body,
      ContentType: opts.contentType,
    }),
  );
  return key;
}

/** Deterministic object key: one avatar per user, in the shared private bucket. */
export function avatarKey(userId: string): string {
  return `avatars/${userId}`;
}

/** Upload a user avatar and return its object key. Stores the image's
 *  Content-Type so presigned/streamed reads serve it back correctly. */
export async function putAvatar(opts: {
  userId: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  const key = avatarKey(opts.userId);
  await client().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: opts.body,
      ContentType: opts.contentType,
    }),
  );
  return key;
}

/** Read a candidate photo back as bytes + its stored Content-Type. Streamed
 *  through our own origin (not a presigned redirect) so the profile `<img>`
 *  stays same-origin and satisfies the `img-src 'self'` CSP. */
export async function getPhoto(
  key: string,
): Promise<{ body: ArrayBuffer; contentType: string }> {
  const out = await client().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if (!out.Body) throw new Error("Empty S3 object body.");
  const bytes = await out.Body.transformToByteArray();
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return { body, contentType: out.ContentType ?? "application/octet-stream" };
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
