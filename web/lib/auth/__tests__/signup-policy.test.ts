import { describe, expect, it } from "vitest";
import { decideSignup, type SignupPolicyInput } from "../signup-policy";

const DENIED: SignupPolicyInput = {
  publicSignupEnabled: false,
  memberInvitePending: false,
  founderInvitePending: false,
};

describe("decideSignup", () => {
  it("denies by default — registration is invite-only", () => {
    expect(decideSignup(DENIED)).toEqual({ allowed: false });
  });

  it("allows a pending member invitation", () => {
    expect(decideSignup({ ...DENIED, memberInvitePending: true })).toEqual({
      allowed: true,
      reason: "member-invitation",
    });
  });

  it("allows a pending founder invitation", () => {
    expect(decideSignup({ ...DENIED, founderInvitePending: true })).toEqual({
      allowed: true,
      reason: "founder-invitation",
    });
  });

  it("allows anyone when public signup is enabled", () => {
    expect(decideSignup({ ...DENIED, publicSignupEnabled: true })).toEqual({
      allowed: true,
      reason: "public",
    });
  });

  // Expiry and status filter in the resolver, so they reach this function as `false`.
  it("denies when the only invitation is expired or cancelled", () => {
    expect(decideSignup(DENIED)).toEqual({ allowed: false });
  });

  it("reports the public reason ahead of any invitation", () => {
    const grant = decideSignup({
      publicSignupEnabled: true,
      memberInvitePending: true,
      founderInvitePending: true,
    });
    expect(grant).toEqual({ allowed: true, reason: "public" });
  });

  it("prefers the member invitation when both kinds are pending", () => {
    const grant = decideSignup({
      publicSignupEnabled: false,
      memberInvitePending: true,
      founderInvitePending: true,
    });
    expect(grant).toEqual({ allowed: true, reason: "member-invitation" });
  });

  it("is exhaustive over every input combination", () => {
    const bools = [false, true];
    for (const publicSignupEnabled of bools) {
      for (const memberInvitePending of bools) {
        for (const founderInvitePending of bools) {
          const input = { publicSignupEnabled, memberInvitePending, founderInvitePending };
          const expected = publicSignupEnabled || memberInvitePending || founderInvitePending;
          expect(decideSignup(input).allowed).toBe(expected);
        }
      }
    }
  });
});
