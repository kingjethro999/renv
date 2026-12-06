import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import {
  addAudit,
  addOrgMember,
  getMembership,
  getOrg,
  getUserByEmail,
  type OrgRole,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const ROLES = new Set(["member", "admin"]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    const org = getOrg(id);
    const membership = org ? getMembership(id, user.id) : null;
    if (!org || !membership) {
      throw new HttpError("Organization not found.", 404);
    }
    if (membership.role !== "owner" && membership.role !== "admin") {
      throw new HttpError("Only organization owners and admins can add members.", 403);
    }
    const limit = rateLimit(`org-invite:${user.id}`, 20, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const roleRaw = typeof body.role === "string" ? body.role : "member";
    if (!email.includes("@") || email.length > 254) {
      throw new HttpError("Enter a valid email address.", 400);
    }
    if (!ROLES.has(roleRaw)) {
      throw new HttpError("Invalid role.", 400);
    }
    const target = getUserByEmail(email);
    if (!target) throw new HttpError("No account found for that email.", 404);
    if (getMembership(id, target.id)) {
      throw new HttpError("That person is already a member.", 409);
    }
    addOrgMember(id, target.id, roleRaw as OrgRole);
    addAudit({
      userId: user.id,
      repoId: null,
      action: "org.member.add",
      targetName: email,
    });
    return json(
      {
        member: {
          user_id: target.id,
          email: target.email,
          display_name: target.display_name,
          role: roleRaw,
        },
      },
      201
    );
  } catch (err) {
    return handle("orgs.members.add", err);
  }
}
