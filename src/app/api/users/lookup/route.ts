import { handle, HttpError, json, requireUser } from "@/lib/server/http";
import { getUserByEmail } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

/**
 * Minimal collaborator lookup by email (session required, rate-limited).
 * Returns only what sharing needs: user id + identity public key.
 */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const limit = rateLimit(`lookup:${user.id}`, 10, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many lookups. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const email = new URL(req.url).searchParams.get("email") ?? "";
    if (!email.includes("@") || email.length > 254) {
      throw new HttpError("Enter a valid email address.", 400);
    }
    const found = getUserByEmail(email);
    if (!found) throw new HttpError("No account found for that email.", 404);
    return json({
      userId: found.id,
      email: found.email,
      displayName: found.display_name,
      publicKey: found.identity_public_key,
    });
  } catch (err) {
    return handle("users.lookup", err);
  }
}
