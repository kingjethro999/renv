import {
  assertSameOrigin,
  handle,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { addAudit, updateUserDisplayName } from "@/lib/server/db";

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = await readJson(req);
    const rawName = typeof body.displayName === "string" ? body.displayName.trim() : "";
    const displayName = rawName.length > 0 ? rawName.slice(0, 80) : null;

    const updated = updateUserDisplayName(user.id, displayName);
    addAudit({
      userId: user.id,
      repoId: null,
      action: "account.profile.update",
      targetName: displayName ?? "(cleared)",
    });

    return json({
      user: {
        id: updated?.id ?? user.id,
        email: updated?.email ?? user.email,
        displayName: updated?.display_name ?? displayName,
      },
    });
  } catch (err) {
    return handle("account.profile.update", err);
  }
}
