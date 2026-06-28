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

import {
  avatarKey,
  getPhoto,
  photoKey,
  presignResumeUrl,
  putAvatar,
  putPhoto,
  putResume,
  resumeKey,
} from "./s3";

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

describe("candidate photo storage", () => {
  beforeEach(() => {
    h.send.mockReset();
    h.getSignedUrl.mockReset();
  });

  it("derives a tenant-partitioned key (one photo per candidate)", () => {
    expect(photoKey("org-1", "cand-1")).toBe("photos/org-1/cand-1");
  });

  it("uploads with the given content type and returns the key", async () => {
    h.send.mockResolvedValueOnce({});
    const key = await putPhoto({
      orgId: "org-1",
      candidateId: "cand-1",
      body: Buffer.from("img"),
      contentType: "image/png",
    });
    expect(key).toBe("photos/org-1/cand-1");
    expect(h.send).toHaveBeenCalledTimes(1);
  });

  it("reads the stored object back as bytes + its content type", async () => {
    h.send.mockResolvedValueOnce({
      Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) },
      ContentType: "image/png",
    });
    const out = await getPhoto("photos/org-1/cand-1");
    expect(out.contentType).toBe("image/png");
    expect(out.body).toBeInstanceOf(ArrayBuffer);
    expect(Array.from(new Uint8Array(out.body))).toEqual([1, 2, 3]);
    expect(h.send).toHaveBeenCalledTimes(1);
  });
});

describe("user avatar storage", () => {
  beforeEach(() => {
    h.send.mockReset();
  });

  it("derives a per-user key", () => {
    expect(avatarKey("user-1")).toBe("avatars/user-1");
  });

  it("uploads with the given content type and returns the key", async () => {
    h.send.mockResolvedValueOnce({});
    const key = await putAvatar({
      userId: "user-1",
      body: Buffer.from("img"),
      contentType: "image/webp",
    });
    expect(key).toBe("avatars/user-1");
    expect(h.send).toHaveBeenCalledTimes(1);
  });
});
