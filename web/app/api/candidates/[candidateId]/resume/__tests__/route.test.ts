import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ authorize: vi.fn(), find: vi.fn(), presign: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/repositories/candidate", () => ({ findCandidateRowById: h.find }));
vi.mock("@/lib/storage/s3", () => ({ presignResumeUrl: h.presign }));

import { GET } from "../route";

const CID = "11111111-1111-4111-8111-111111111111";
const req = (url = `http://localhost/api/candidates/${CID}/resume`) => new Request(url);
const ctx = (candidateId = CID) => ({ params: Promise.resolve({ candidateId }) });

describe("GET /api/candidates/[candidateId]/resume", () => {
  beforeEach(() => {
    h.authorize.mockReset();
    h.find.mockReset();
    h.presign.mockReset();
    h.authorize.mockResolvedValue({ ok: true, viewer: { orgId: "org-a" } });
  });

  it("403s without looking up the candidate when the caller lacks candidate:read", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "denied" });
    const res = await GET(req(), ctx());
    expect(res.status).toBe(403);
    expect(h.find).not.toHaveBeenCalled();
  });

  it("404s when the candidate is not in the caller's org", async () => {
    h.find.mockResolvedValueOnce(null);
    const res = await GET(req(), ctx());
    expect(res.status).toBe(404);
    expect(h.presign).not.toHaveBeenCalled();
  });

  it("404s when no résumé is stored", async () => {
    h.find.mockResolvedValueOnce({ id: CID, resumeKey: null, resumeFilename: "cv.pdf" });
    const res = await GET(req(), ctx());
    expect(res.status).toBe(404);
  });

  it("redirects to a presigned URL (inline by default)", async () => {
    h.find.mockResolvedValueOnce({ id: CID, resumeKey: "resumes/org-a/c.pdf", resumeFilename: "cv.pdf" });
    h.presign.mockResolvedValueOnce("https://s3.example/inline");
    const res = await GET(req(), ctx());
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://s3.example/inline");
    expect(h.presign).toHaveBeenCalledWith("resumes/org-a/c.pdf", { download: false, filename: "cv.pdf" });
  });

  it("passes download=1 through as an attachment", async () => {
    h.find.mockResolvedValueOnce({ id: CID, resumeKey: "k", resumeFilename: "cv.pdf" });
    h.presign.mockResolvedValueOnce("https://s3.example/dl");
    const res = await GET(req(`http://localhost/api/candidates/${CID}/resume?download=1`), ctx());
    expect(res.status).toBe(302);
    expect(h.presign).toHaveBeenCalledWith("k", { download: true, filename: "cv.pdf" });
  });
});
