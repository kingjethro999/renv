import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  requireUser,
} from "@/lib/server/http";
import { addAudit, deleteRepo, getAccessibleRepo, getOwnedRepo } from "@/lib/server/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const accessible = getAccessibleRepo(id, user.id);
    if (!accessible) throw new HttpError("Repository not found.", 404);
    return json({
      repository: accessible,
      access: accessible.access,
      shareWrappedKey: accessible.share_wrapped_key,
      sharerId: accessible.sharer_id,
    });
  } catch (err) {
    return handle("repos.get", err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    const repo = getOwnedRepo(id, user.id);
    if (!repo) throw new HttpError("Repository not found.", 404);
    deleteRepo(id, user.id);
    addAudit({ userId: user.id, repoId: id, action: "repo.delete" });
    return json({ ok: true });
  } catch (err) {
    return handle("repos.delete", err);
  }
}
