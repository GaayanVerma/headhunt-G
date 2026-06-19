import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  structureRole: vi.fn(),
  createRole: vi.fn(),
}));
vi.mock("@/lib/ai/structureRole", () => ({ structureRole: h.structureRole }));
vi.mock("@/lib/repositories/role", () => ({ createRole: h.createRole }));
vi.mock("@/lib/auth/session", () => ({
  getCurrentOrgId: vi.fn(async () => "00000000-0000-4000-8000-0000000000aa"),
}));

import { RoleStructuringError } from "@/lib/ai/errors";
import { POST } from "./route";

function post(body: unknown, raw = false): Request {
  return new Request("http://localhost/api/roles", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ? (body as string) : JSON.stringify(body),
  });
}

describe("POST /api/roles", () => {
  beforeEach(() => {
    h.structureRole.mockReset();
    h.createRole.mockReset();
  });

  it("rejects a non-JSON body with 400", async () => {
    const res = await POST(post("not json{", true));
    expect(res.status).toBe(400);
  });

  it("rejects an invalid schema with 400 and the field message", async () => {
    const res = await POST(post({ title: "", rawJd: "short" }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { success: boolean; error: string };
    expect(body.success).toBe(false);
    expect(body.error).toBeTruthy();
    expect(h.structureRole).not.toHaveBeenCalled();
  });

  it("structures the JD and creates the role with 201", async () => {
    h.structureRole.mockResolvedValueOnce({ title: "Backend Engineer" });
    h.createRole.mockResolvedValueOnce({ id: "role-1" });

    const res = await POST(
      post({ title: "Backend Engineer", rawJd: "We need a backend engineer for payments." }),
    );

    expect(res.status).toBe(201);
    const body = (await res.json()) as { success: boolean; data: { roleId: string } };
    expect(body).toEqual({ success: true, data: { roleId: "role-1" } });
    expect(h.createRole).toHaveBeenCalledTimes(1);
  });

  it("maps a RoleStructuringError to a friendly 500", async () => {
    h.structureRole.mockRejectedValueOnce(new RoleStructuringError([]));
    const res = await POST(
      post({ title: "BE", rawJd: "We need a backend engineer for payments." }),
    );
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/structure that job description/i);
  });

  it("maps an unexpected error to a generic 500", async () => {
    h.structureRole.mockResolvedValueOnce({ title: "BE" });
    h.createRole.mockRejectedValueOnce(new Error("db down"));
    const res = await POST(
      post({ title: "BE", rawJd: "We need a backend engineer for payments." }),
    );
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/could not create the role/i);
  });
});
