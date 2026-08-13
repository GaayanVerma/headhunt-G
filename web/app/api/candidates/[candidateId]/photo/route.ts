import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { findCandidateRowById, updateCandidate } from "@/lib/repositories/candidate";
import { getPhoto, photoKey, putPhoto } from "@/lib/storage/s3";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "@/lib/validation/forms";

/** Mirrors the presign TTL: long enough to help, short enough that a re-upload
 *  (same key) shows through quickly. The edit-form preview also cache-busts. */
const PHOTO_CACHE_SECONDS = 300;

// S3 SDK needs the Node runtime; resolve per-request (auth + fresh presign/upload).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The stable internal path stored in `photo_url` for an uploaded candidate photo. */
function photoPath(candidateId: string): string {
  return `/api/candidates/${candidateId}/photo`;
}

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

/**
 * Org-scoped candidate photo. Verifies the candidate belongs to the caller's
 * org and has an uploaded photo (its `photo_url` points back at this route),
 * then streams the image bytes from the private bucket. Served same-origin (not
 * a presigned redirect) so the profile `<img>` satisfies `img-src 'self'`.
 * External `photo_url`s are rendered directly by the client and never reach here.
 */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ candidateId: string }> },
): Promise<Response> {
  const { candidateId } = await ctx.params;
  const auth = await authorize(Permission.CandidateRead);
  if (!auth.ok) return new Response(auth.error, { status: 403 });
  const orgId = auth.viewer.orgId;

  const candidate = await findCandidateRowById(orgId, candidateId);
  if (!candidate || candidate.photoUrl !== photoPath(candidateId)) {
    return new Response("Photo not found.", { status: 404 });
  }

  try {
    const photo = await getPhoto(photoKey(orgId, candidateId));
    return new Response(photo.body, {
      status: 200,
      headers: {
        "Content-Type": photo.contentType,
        "Cache-Control": `private, max-age=${PHOTO_CACHE_SECONDS}`,
      },
    });
  } catch {
    return new Response("Photo storage is unavailable.", { status: 503 });
  }
}

/**
 * Upload a candidate photo (multipart `file`). Stores the image privately in
 * S3 and points `photo_url` at this route so the profile renders it via the
 * presigned GET above. Org-scoped — only a candidate in the caller's org.
 */
export async function POST(
  request: Request,
  ctx: { params: Promise<{ candidateId: string }> },
): Promise<Response> {
  const { candidateId } = await ctx.params;
  const auth = await authorize(Permission.CandidateUpdate);
  if (!auth.ok) return json({ success: false, error: auth.error }, 403);
  const orgId = auth.viewer.orgId;

  const candidate = await findCandidateRowById(orgId, candidateId);
  if (!candidate) return json({ success: false, error: "Candidate not found." }, 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ success: false, error: "Expected multipart form data." }, 400);
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return json({ success: false, error: "Choose an image to upload." }, 400);
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return json({ success: false, error: "Image is larger than 5 MB." }, 413);
  }
  if (!PHOTO_MIME_TYPES.includes(file.type)) {
    return json({ success: false, error: "Use a JPEG, PNG, or WebP image." }, 415);
  }

  try {
    const body = Buffer.from(await file.arrayBuffer());
    await putPhoto({ orgId, candidateId, body, contentType: file.type });
    const photoUrl = photoPath(candidateId);
    await updateCandidate(orgId, candidateId, { photoUrl });
    return json({ success: true, data: { photoUrl } }, 200);
  } catch {
    return json({ success: false, error: "Photo storage is unavailable." }, 503);
  }
}
