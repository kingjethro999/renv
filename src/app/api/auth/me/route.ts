import { handle, HttpError, json } from "@/lib/server/http";
import { getSessionUser } from "@/lib/server/session";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) throw new HttpError("Not signed in.", 401);
    return json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
      },
      vault: {
        setup: Boolean(user.wrapped_vault_key),
        salt: user.vault_salt,
        wrappedVaultKey: user.wrapped_vault_key,
      },
    });
  } catch (err) {
    return handle("auth.me", err);
  }
}
