import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  requireUser,
} from "@/lib/server/http";
import { addAudit, deleteShare, getOwnedRepo } from "@/lib/server/db";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; shareId: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id, shareId } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Repository not found.", 404);
    }
    const removed = deleteShare(shareId, id);
    if (!removed) {
      throw new HttpError("Share not found.", 404);
    }
    addAudit({
      userId: user.id,
      repoId: id,
      action: "repo.unshare",
      targetName: shareId,
    });
    return json({ ok: true });
  } catch (err) {
    return handle("shares.delete", err);
  }
}
