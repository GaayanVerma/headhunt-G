import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  authorize: vi.fn(),
  find: vi.fn(),
  update: vi.fn(),
  getPhoto: vi.fn(),
  put: vi.fn(),
}));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/repositories/candidate", () => ({
  findCandidateRowById: h.find,
  updateCandidate: h.update,
}));
vi.mock("@/lib/storage/s3", () => ({
  getPhoto: h.getPhoto,
  putPhoto: h.put,
  photoKey: (orgId: string, candidateId: string) => `photos/${orgId}/${candidateId}`,
}));

import { MAX_PHOTO_BYTES } from "@/lib/validation/forms";
import { GET, POST } from "../route";

const CID = "11111111-1111-4111-8111-111111111111";
const PATH = `/api/candidates/${CID}/photo`;
const ctx = (candidateId = CID) => ({ params: Promise.resolve({ candidateId }) });

const getReq = () => new Request(`http://localhost${PATH}`);
function imageFile(opts: { type?: string; size?: number; name?: string } = {}): File {
  const size = opts.size ?? 1024;
  return new File([new Uint8Array(size)], opts.name ?? "photo.png", {
    type: opts.type ?? "image/png",
  });
}
function postReq(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return POST(new Request(`http://localhost${PATH}`, { method: "POST", body: form }), ctx());
}

describe("GET /api/candidates/[candidateId]/photo", () => {
  beforeEach(() => {
    h.authorize.mockReset();
    h.find.mockReset();
    h.getPhoto.mockReset();
    h.authorize.mockResolvedValue({ ok: true, viewer: { orgId: "org-a" } });
  });

  it("403s without looking up the candidate when the caller lacks candidate:read", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "denied" });
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(403);
    expect(h.find).not.toHaveBeenCalled();
  });

  it("404s when the candidate is not in the caller's org", async () => {
    h.find.mockResolvedValueOnce(null);
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(404);
    expect(h.getPhoto).not.toHaveBeenCalled();
  });

  it("404s when the candidate has no uploaded photo", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(404);
    expect(h.getPhoto).not.toHaveBeenCalled();
  });

  it("404s when photoUrl is an external URL (not our route)", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: "https://example.com/p.jpg" });
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(404);
    expect(h.getPhoto).not.toHaveBeenCalled();
  });

  it("streams the image bytes (same-origin) when an uploaded photo exists", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: PATH });
    h.getPhoto.mockResolvedValueOnce({ body: new Uint8Array([1, 2, 3]).buffer, contentType: "image/png" });
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect(h.getPhoto).toHaveBeenCalledWith(`photos/org-a/${CID}`);
  });

  it("503s when photo storage is unavailable", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: PATH });
    h.getPhoto.mockRejectedValueOnce(new Error("no bucket"));
    const res = await GET(getReq(), ctx());
    expect(res.status).toBe(503);
  });
});

describe("POST /api/candidates/[candidateId]/photo", () => {
  beforeEach(() => {
    h.authorize.mockReset();
    h.find.mockReset();
    h.update.mockReset();
    h.put.mockReset();
    h.authorize.mockResolvedValue({ ok: true, viewer: { orgId: "org-a" } });
  });

  it("403s without looking up the candidate when the caller lacks candidate:update", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "denied" });
    const res = await postReq(imageFile());
    expect(res.status).toBe(403);
    expect(h.find).not.toHaveBeenCalled();
  });

  it("404s when the candidate is not in the caller's org", async () => {
    h.find.mockResolvedValueOnce(null);
    const res = await postReq(imageFile());
    expect(res.status).toBe(404);
    expect(h.put).not.toHaveBeenCalled();
  });

  it("400s when no file is attached", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    const res = await postReq();
    expect(res.status).toBe(400);
    expect(h.put).not.toHaveBeenCalled();
  });

  it("413s when the image is larger than the cap", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    const res = await postReq(imageFile({ size: MAX_PHOTO_BYTES + 1 }));
    expect(res.status).toBe(413);
    expect(h.put).not.toHaveBeenCalled();
  });

  it("415s for a disallowed content type (e.g. SVG)", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    const res = await postReq(imageFile({ type: "image/svg+xml", name: "p.svg" }));
    expect(res.status).toBe(415);
    expect(h.put).not.toHaveBeenCalled();
  });

  it("uploads the image and sets photo_url to the internal route", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    h.put.mockResolvedValueOnce(`photos/org-a/${CID}`);
    h.update.mockResolvedValueOnce({ id: CID });
    const res = await postReq(imageFile({ type: "image/png" }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; data?: { photoUrl: string } };
    expect(body.success).toBe(true);
    expect(body.data?.photoUrl).toBe(PATH);
    expect(h.put).toHaveBeenCalledWith(
      expect.objectContaining({ orgId: "org-a", candidateId: CID, contentType: "image/png" }),
    );
    expect(h.update).toHaveBeenCalledWith("org-a", CID, { photoUrl: PATH });
  });

  it("503s when the upload to storage fails", async () => {
    h.find.mockResolvedValueOnce({ id: CID, photoUrl: null });
    h.put.mockRejectedValueOnce(new Error("no bucket"));
    const res = await postReq(imageFile());
    expect(res.status).toBe(503);
    expect(h.update).not.toHaveBeenCalled();
  });
});
