import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  user: vi.fn(),
  setImage: vi.fn(),
  getPhoto: vi.fn(),
  put: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: h.user }));
vi.mock("@/lib/repositories/user", () => ({ setUserImage: h.setImage }));
vi.mock("@/lib/storage/s3", () => ({
  getPhoto: h.getPhoto,
  putAvatar: h.put,
  avatarKey: (userId: string) => `avatars/${userId}`,
}));

import { MAX_PHOTO_BYTES } from "@/lib/validation/forms";
import { GET, POST } from "./route";

const AVATAR_PATH = "/api/account/avatar";
const U = { id: "user-1", name: "Ada", email: "ada@x.dev", image: null as string | null };

function imageFile(opts: { type?: string; size?: number } = {}): File {
  return new File([new Uint8Array(opts.size ?? 1024)], "a.png", { type: opts.type ?? "image/png" });
}
function postReq(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return POST(new Request(`http://localhost${AVATAR_PATH}`, { method: "POST", body: form }));
}

describe("GET /api/account/avatar", () => {
  beforeEach(() => {
    h.user.mockReset();
    h.getPhoto.mockReset();
  });

  it("401s when unauthenticated", async () => {
    h.user.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    expect(h.getPhoto).not.toHaveBeenCalled();
  });

  it("404s when the user has no uploaded avatar", async () => {
    h.user.mockResolvedValueOnce({ ...U, image: null });
    expect((await GET()).status).toBe(404);
    expect(h.getPhoto).not.toHaveBeenCalled();
  });

  it("404s when user.image is an external URL", async () => {
    h.user.mockResolvedValueOnce({ ...U, image: "https://example.com/a.jpg" });
    expect((await GET()).status).toBe(404);
  });

  it("streams the avatar bytes when one exists", async () => {
    h.user.mockResolvedValueOnce({ ...U, image: AVATAR_PATH });
    h.getPhoto.mockResolvedValueOnce({ body: new Uint8Array([4, 5]).buffer, contentType: "image/webp" });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([4, 5]));
    expect(h.getPhoto).toHaveBeenCalledWith("avatars/user-1");
  });

  it("503s when storage is unavailable", async () => {
    h.user.mockResolvedValueOnce({ ...U, image: AVATAR_PATH });
    h.getPhoto.mockRejectedValueOnce(new Error("no bucket"));
    expect((await GET()).status).toBe(503);
  });
});

describe("POST /api/account/avatar", () => {
  beforeEach(() => {
    h.user.mockReset();
    h.setImage.mockReset();
    h.put.mockReset();
  });

  it("401s when unauthenticated", async () => {
    h.user.mockResolvedValueOnce(null);
    expect((await postReq(imageFile())).status).toBe(401);
    expect(h.put).not.toHaveBeenCalled();
  });

  it("400s when no file is attached", async () => {
    h.user.mockResolvedValueOnce(U);
    expect((await postReq()).status).toBe(400);
  });

  it("413s when the image is too large", async () => {
    h.user.mockResolvedValueOnce(U);
    expect((await postReq(imageFile({ size: MAX_PHOTO_BYTES + 1 }))).status).toBe(413);
  });

  it("415s for a disallowed content type", async () => {
    h.user.mockResolvedValueOnce(U);
    expect((await postReq(imageFile({ type: "image/svg+xml" }))).status).toBe(415);
  });

  it("uploads and points user.image at the avatar route", async () => {
    h.user.mockResolvedValueOnce(U);
    h.put.mockResolvedValueOnce("avatars/user-1");
    h.setImage.mockResolvedValueOnce(undefined);
    const res = await postReq(imageFile({ type: "image/png" }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; data?: { image: string } };
    expect(body.success).toBe(true);
    expect(body.data?.image).toBe(AVATAR_PATH);
    expect(h.put).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1", contentType: "image/png" }),
    );
    expect(h.setImage).toHaveBeenCalledWith("user-1", AVATAR_PATH);
  });

  it("503s when the upload fails", async () => {
    h.user.mockResolvedValueOnce(U);
    h.put.mockRejectedValueOnce(new Error("no bucket"));
    const res = await postReq(imageFile());
    expect(res.status).toBe(503);
    expect(h.setImage).not.toHaveBeenCalled();
  });
});
