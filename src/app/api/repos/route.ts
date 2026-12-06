import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { createRepo, getMembership, getOrg, listAccessibleRepos } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const WRAPPED_RE =
  /^v1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/;

export async function GET() {
  try {
    const user = await requireUser();
    return json({ repositories: listAccessibleRepos(user.id) });
  } catch (err) {
    return handle("repos.list", err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`repos-create:${user.id}`, 20, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const wrappedKey = body.wrappedKey;
    if (name.length < 1 || name.length > 80) {
      throw new HttpError("Repository name must be 1–80 characters.", 400);
    }
    if (
      typeof wrappedKey !== "string" ||
      wrappedKey.length > 512 ||
      !WRAPPED_RE.test(wrappedKey)
    ) {
      throw new HttpError("Invalid wrapped repository key.", 400);
    }
    const orgId =
      typeof body.orgId === "string" && body.orgId.length > 0
        ? body.orgId
        : null;
    if (orgId) {
      const org = getOrg(orgId);
      const membership = org ? getMembership(orgId, user.id) : null;
      if (!org || !membership) {
        throw new HttpError("You are not a member of that organization.", 403);
      }
    }
    const repo = createRepo({ ownerId: user.id, name, wrappedKey, orgId });
    return json({ repository: repo }, 201);
  } catch (err) {
    return handle("repos.create", err);
  }
}
