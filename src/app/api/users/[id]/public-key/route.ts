import { handle, HttpError, json, requireUser } from "@/lib/server/http";
import { getIdentityPublicKey } from "@/lib/server/db";

/** Public identity key for a user (public by design; enables key sharing). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireUser();
    const { id } = await params;
    const publicKey = getIdentityPublicKey(id);
    if (!publicKey) {
      throw new HttpError("That user has no identity key yet.", 404);
    }
    return json({ publicKey });
  } catch (err) {
    return handle("users.publicKey", err);
  }
}
