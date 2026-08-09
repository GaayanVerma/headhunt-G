import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { findCandidateRowById } from "@/lib/repositories/candidate";
import { presignResumeUrl } from "@/lib/storage/s3";

// S3 SDK needs the Node runtime; always resolve per-request (auth + fresh presign).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Org-scoped résumé access. Verifies the candidate belongs to the caller's org,
 * then 302-redirects to a short-lived presigned S3 URL (`inline` to preview,
 * `attachment` with `?download=1` to download). 404 when there's no stored file.
 */
export async function GET(
  request: Request,
  ctx: { params: Promise<{ candidateId: string }> },
): Promise<Response> {
  const { candidateId } = await ctx.params;
  const auth = await authorize(Permission.CandidateRead);
  if (!auth.ok) return new Response(auth.error, { status: 403 });
  const orgId = auth.viewer.orgId;

  const candidate = await findCandidateRowById(orgId, candidateId);
  if (!candidate || !candidate.resumeKey) {
    return new Response("Résumé not found.", { status: 404 });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  try {
    const url = await presignResumeUrl(candidate.resumeKey, {
      download,
      filename: candidate.resumeFilename ?? undefined,
    });
    return Response.redirect(url, 302);
  } catch {
    return new Response("Résumé storage is unavailable.", { status: 503 });
  }
}
