import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  findRoleById: vi.fn(),
  createCandidate: vi.fn(),
  upsert: vi.fn(),
  normalize: vi.fn(),
  evaluate: vi.fn(),
  extractTextFromPdf: vi.fn(),
  authorize: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ env: { ANTHROPIC_MODEL: "test-model" } }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/repositories/role", () => ({
  findRoleById: h.findRoleById,
  roleRequirementsFromRow: (r: unknown) => r,
}));
vi.mock("@/lib/repositories/candidate", () => ({ createCandidate: h.createCandidate }));
vi.mock("@/lib/repositories/evaluation", () => ({ upsertEvaluation: h.upsert }));
vi.mock("@/lib/ai/normalizeCandidate", () => ({ normalizeCandidate: h.normalize }));
vi.mock("@/lib/ai/evaluate", () => ({ evaluate: h.evaluate }));
vi.mock("@/lib/parsing/pdf", () => ({
  extractTextFromPdf: h.extractTextFromPdf,
  PdfExtractionError: class PdfExtractionError extends Error {},
}));

import { CandidateNormalizationError, EvaluationEngineError } from "@/lib/ai/errors";
import { PdfExtractionError } from "@/lib/parsing/pdf";
import { POST } from "../route";

const ROLE_ID = "11111111-1111-4111-8111-111111111111";
const ROLE = { id: ROLE_ID, requirements: { title: "BE" } };
const PROFILE = { name: "Ada", headline: "Engineer", skills: [] };
const RESULT = { overallScore: 80, recommendation: "strong_match" };

function postForm(form: FormData, roleId = ROLE_ID) {
  const request = new Request(`http://localhost/api/roles/${roleId}/candidates`, {
    method: "POST",
    body: form,
  });
  return POST(request, { params: Promise.resolve({ roleId }) });
}

function textForm(text: string): FormData {
  const fd = new FormData();
  fd.append("text", text);
  return fd;
}

describe("POST /api/roles/[roleId]/candidates", () => {
  beforeEach(() => {
    Object.values(h).forEach((fn) => fn.mockReset());
    h.authorize.mockResolvedValue({
      ok: true,
      viewer: { orgId: "00000000-0000-4000-8000-0000000000aa", can: () => true },
    });
  });

  it("returns 403 without finding the role when the caller lacks candidate:create", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "You don't have permission to do that." });
    const res = await postForm(textForm("profile text"));
    expect(res.status).toBe(403);
    expect(h.findRoleById).not.toHaveBeenCalled();
  });

  it("returns 403 when the caller has candidate:create but not evaluation:create", async () => {
    h.authorize.mockResolvedValueOnce({
      ok: true,
      viewer: { orgId: "00000000-0000-4000-8000-0000000000aa", can: () => false },
    });
    const res = await postForm(textForm("profile text"));
    expect(res.status).toBe(403);
    expect(h.findRoleById).not.toHaveBeenCalled();
  });

  it("404s when the role is not found", async () => {
    h.findRoleById.mockResolvedValueOnce(null);
    const res = await postForm(textForm("profile text"));
    expect(res.status).toBe(404);
  });

  it("400s when the body is not multipart form data", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    const request = new Request(`http://localhost/api/roles/${ROLE_ID}/candidates`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nope: true }),
    });
    const res = await POST(request, { params: Promise.resolve({ roleId: ROLE_ID }) });
    expect(res.status).toBe(400);
  });

  it("400s when neither a file nor text is provided", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    const res = await postForm(new FormData());
    expect(res.status).toBe(400);
  });

  it("creates candidate + evaluation from pasted text with 201", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.normalize.mockResolvedValueOnce(PROFILE);
    h.createCandidate.mockResolvedValueOnce({ candidate: { id: "cand-1" } });
    h.evaluate.mockResolvedValueOnce(RESULT);
    h.upsert.mockResolvedValueOnce({ id: "eval-1" });

    const res = await postForm(textForm("a pasted candidate profile"));

    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      success: boolean;
      data: { candidateId: string; evaluationId: string };
    };
    expect(body).toEqual({
      success: true,
      data: { candidateId: "cand-1", evaluationId: "eval-1" },
    });
  });

  it("extracts text from an uploaded PDF on the file path", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.extractTextFromPdf.mockResolvedValueOnce("extracted pdf text");
    h.normalize.mockResolvedValueOnce(PROFILE);
    h.createCandidate.mockResolvedValueOnce({ candidate: { id: "cand-2" } });
    h.evaluate.mockResolvedValueOnce(RESULT);
    h.upsert.mockResolvedValueOnce({ id: "eval-2" });

    const fd = new FormData();
    fd.append("file", new File(["%PDF-1.4 ..."], "cv.pdf", { type: "application/pdf" }));
    const res = await postForm(fd);

    expect(res.status).toBe(201);
    expect(h.extractTextFromPdf).toHaveBeenCalledTimes(1);
  });

  it("accepts a structured JSON file, skipping normalization", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.createCandidate.mockResolvedValueOnce({ candidate: { id: "cand-json" } });
    h.evaluate.mockResolvedValueOnce(RESULT);
    h.upsert.mockResolvedValueOnce({ id: "eval-json" });

    const fd = new FormData();
    fd.append(
      "file",
      new File([JSON.stringify({ name: "Ada Lovelace" })], "candidate.json", {
        type: "application/json",
      }),
    );
    const res = await postForm(fd);

    expect(res.status).toBe(201);
    expect(h.normalize).not.toHaveBeenCalled();
  });

  it("422s when the uploaded .json file isn't valid JSON", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    const fd = new FormData();
    fd.append("file", new File(["not json"], "candidate.json", { type: "application/json" }));
    const res = await postForm(fd);
    expect(res.status).toBe(422);
  });

  it("422s when the PDF cannot be parsed", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.extractTextFromPdf.mockRejectedValueOnce(new PdfExtractionError("bad pdf"));

    const fd = new FormData();
    fd.append("file", new File(["garbage"], "cv.pdf", { type: "application/pdf" }));
    const res = await postForm(fd);

    expect(res.status).toBe(422);
  });

  it("422s when the profile fails normalization", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.normalize.mockRejectedValueOnce(new CandidateNormalizationError([]));
    const res = await postForm(textForm("a pasted candidate profile"));
    expect(res.status).toBe(422);
  });

  it("500s when evaluation fails", async () => {
    h.findRoleById.mockResolvedValueOnce(ROLE);
    h.normalize.mockResolvedValueOnce(PROFILE);
    h.createCandidate.mockResolvedValueOnce({ candidate: { id: "cand-3" } });
    h.evaluate.mockRejectedValueOnce(new EvaluationEngineError([]));
    const res = await postForm(textForm("a pasted candidate profile"));
    expect(res.status).toBe(500);
  });
});
