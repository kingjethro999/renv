import {
  assertSameOrigin,
  handle,
  HttpError,
  json,
  readJson,
  requireUser,
} from "@/lib/server/http";
import { addAudit, createOrg, listOrgsForUser } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

export async function GET() {
  try {
    const user = await requireUser();
    return json({ organizations: listOrgsForUser(user.id) });
  } catch (err) {
    return handle("orgs.list", err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`orgs-create:${user.id}`, 10, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 80) {
      throw new HttpError("Organization name must be 1 to 80 characters.", 400);
    }
    const org = createOrg(user.id, name);
    addAudit({ userId: user.id, repoId: null, action: "org.create" });
    return json({ organization: org }, 201);
  } catch (err) {
    return handle("orgs.create", err);
  }
}
