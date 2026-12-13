import { handle, HttpError, json, requireUser } from "@/lib/server/http";
import { getAccessibleRepo, listRepoAudit } from "@/lib/server/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const acc = getAccessibleRepo(id, user.id);
    if (!acc) throw new HttpError("Repository not found.", 404);
    return json({ events: listRepoAudit(id) });
  } catch (err) {
    return handle("repoAudit.list", err);
  }
}
