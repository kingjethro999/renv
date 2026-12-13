import { handle, json, requireUser } from "@/lib/server/http";
import { listUserAudit } from "@/lib/server/db";

export async function GET() {
  try {
    const user = await requireUser();
    return json({ events: listUserAudit(user.id) });
  } catch (err) {
    return handle("audit.list", err);
  }
}
