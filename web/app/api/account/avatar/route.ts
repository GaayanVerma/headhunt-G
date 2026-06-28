import { getCurrentUser } from "@/lib/auth/session";
import { setUserImage } from "@/lib/repositories/user";
import { avatarKey, getPhoto, putAvatar } from "@/lib/storage/s3";
import { MAX_PHOTO_BYTES, PHOTO_MIME_TYPES } from "@/lib/validation/forms";

// S3 SDK needs the Node runtime; resolve per-request (auth + fresh upload/stream).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Stable value stored in `user.image` once an avatar is uploaded. */
const AVATAR_PATH = "/api/account/avatar";
const CACHE_SECONDS = 300;

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

/**
 * The signed-in user's own avatar. Streams the image bytes same-origin (so it
 * satisfies the `img-src 'self'` CSP); 404 when the user hasn't uploaded one
 * (their `user.image` doesn't point at this route — e.g. it's an external URL).
 */
export async function GET(): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized.", { status: 401 });
  if (user.image !== AVATAR_PATH) return new Response("No avatar.", { status: 404 });

  try {
    const avatar = await getPhoto(avatarKey(user.id));
    return new Response(avatar.body, {
      status: 200,
      headers: {
        "Content-Type": avatar.contentType,
        "Cache-Control": `private, max-age=${CACHE_SECONDS}`,
      },
    });
  } catch {
    return new Response("Avatar storage is unavailable.", { status: 503 });
  }
}

/** Upload the signed-in user's avatar (multipart `file`) and point `user.image`
 *  at this route. */
export async function POST(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return json({ success: false, error: "Unauthorized." }, 401);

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
    await putAvatar({ userId: user.id, body, contentType: file.type });
    await setUserImage(user.id, AVATAR_PATH);
    return json({ success: true, data: { image: AVATAR_PATH } }, 200);
  } catch {
    return json({ success: false, error: "Avatar storage is unavailable." }, 503);
  }
}
