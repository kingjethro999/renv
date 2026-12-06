import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { addAudit, createShare, getOwnedRepo, listShares } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const SHARE_RE =
  /^s1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Repository not found.", 404);
    }
    return json({ shares: listShares(id) });
  } catch (err) {
    return handle("shares.list", err);
  }
}

/**
 * Share this repository's DEK (already wrapped client-side to the
 * grantee's identity public key via ECDH). Owner-only: only the repo
 * owner holds the DEK needed to wrap it for someone else.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    if (!getOwnedRepo(id, user.id)) {
      throw new HttpError("Repository not found.", 404);
    }
    const limit = rateLimit(`shares-create:${user.id}`, 20, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const granteeUserId = body.granteeUserId;
    const wrappedKey = body.wrappedKey;
    if (
      typeof granteeUserId !== "string" ||
      granteeUserId.length === 0 ||
      granteeUserId.length > 64
    ) {
      throw new HttpError("Invalid grantee.", 400);
    }
    if (
      typeof wrappedKey !== "string" ||
      wrappedKey.length > 512 ||
      !SHARE_RE.test(wrappedKey)
    ) {
      throw new HttpError("Invalid wrapped share key.", 400);
    }
    const share = createShare({
      repoId: id,
      granteeUserId,
      sharerId: user.id,
      wrappedKey,
    });
    addAudit({
      userId: user.id,
      repoId: id,
      action: "repo.share",
      targetName: granteeUserId,
    });
    return json({ share }, 201);
  } catch (err) {
    return handle("shares.create", err);
  }
}
