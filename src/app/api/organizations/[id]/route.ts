import { handle, HttpError, json, requireUser } from "@/lib/server/http";
import { getMembership, getOrg, listOrgMembers } from "@/lib/server/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const org = getOrg(id);
    const membership = org ? getMembership(id, user.id) : null;
    if (!org || !membership) {
      throw new HttpError("Organization not found.", 404);
    }
    return json({
      organization: org,
      role: membership.role,
      members: listOrgMembers(id),
    });
  } catch (err) {
    return handle("orgs.get", err);
  }
}
