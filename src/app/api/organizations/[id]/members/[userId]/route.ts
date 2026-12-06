import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  requireUser,
} from "@/lib/server/http";
import { addAudit, getMembership, getOrg, removeOrgMember } from "@/lib/server/db";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id, userId } = await params;
    const org = getOrg(id);
    const membership = org ? getMembership(id, user.id) : null;
    if (!org || !membership) {
      throw new HttpError("Organization not found.", 404);
    }
    if (membership.role !== "owner" && membership.role !== "admin") {
      throw new HttpError("Only organization owners and admins can remove members.", 403);
    }
    if (org.owner_id === userId) {
      throw new HttpError("The organization owner cannot be removed.", 400);
    }
    const removed = removeOrgMember(id, userId);
    if (!removed) {
      throw new HttpError("Member not found.", 404);
    }
    addAudit({
      userId: user.id,
      repoId: null,
      action: "org.member.remove",
      targetName: userId,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("orgs.members.remove", err);
  }
}
