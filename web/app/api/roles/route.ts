import { RoleStructuringError } from "@/lib/ai/errors";
import { structureRole } from "@/lib/ai/structureRole";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { createRole } from "@/lib/repositories/role";
import { createRoleSchema } from "@/lib/validation/forms";

export const runtime = "nodejs";
// 5 min — the Hobby+Fluid ceiling; structureRole is one Sonnet call.
export const maxDuration = 300;

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

export async function POST(request: Request): Promise<Response> {
  const auth = await authorize(Permission.RoleCreate);
  if (!auth.ok) return json({ success: false, error: auth.error }, 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, error: "Request body must be JSON." }, 400);
  }

  const parsed = createRoleSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input." },
      400,
    );
  }

  try {
    const structured = await structureRole(parsed.data.rawJd);
    const requirements = parsed.data.title
      ? { ...structured, title: parsed.data.title }
      : structured;
    const role = await createRole(auth.viewer.orgId, { rawJd: parsed.data.rawJd, requirements });
    return json({ success: true, data: { roleId: role.id } }, 201);
  } catch (err) {
    const error =
      err instanceof RoleStructuringError
        ? "Couldn't structure that job description. Please check it and try again."
        : "Could not create the role. Please try again.";
    return json({ success: false, error }, 500);
  }
}
