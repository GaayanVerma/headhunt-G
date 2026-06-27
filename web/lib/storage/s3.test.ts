import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ send: vi.fn(), getSignedUrl: vi.fn() }));
vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    send = h.send;
  },
  PutObjectCommand: class {
    constructor(public input: unknown) {}
  },
  GetObjectCommand: class {
    constructor(public input: unknown) {}
  },
}));
vi.mock("@aws-sdk/s3-request-presigner", () => ({ getSignedUrl: h.getSignedUrl }));
vi.mock("@/lib/aws-credentials", () => ({ awsCredentials: () => undefined }));
vi.mock("@/lib/env", () => ({ env: { AWS_REGION: "us-east-1", RESUME_BUCKET: "test-bucket" } }));

import { presignResumeUrl, putResume, resumeKey } from "./s3";

describe("résumé storage", () => {
  beforeEach(() => {
    h.send.mockReset();
    h.getSignedUrl.mockReset();
  });

  it("derives a tenant-partitioned key", () => {
    expect(resumeKey("org-1", "cand-1")).toBe("resumes/org-1/cand-1.pdf");
  });

  it("uploads and returns the key", async () => {
    h.send.mockResolvedValueOnce({});
    const key = await putResume({ orgId: "org-1", candidateId: "cand-1", body: Buffer.from("pdf") });
    expect(key).toBe("resumes/org-1/cand-1.pdf");
    expect(h.send).toHaveBeenCalledTimes(1);
  });

  it("presigns a GET url", async () => {
    h.getSignedUrl.mockResolvedValueOnce("https://signed.example");
    const url = await presignResumeUrl("k", { download: true, filename: "cv.pdf" });
    expect(url).toBe("https://signed.example");
    expect(h.getSignedUrl).toHaveBeenCalledTimes(1);
  });
});
