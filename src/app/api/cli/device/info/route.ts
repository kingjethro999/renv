import { handle, HttpError, json, requireUser } from "@/lib/server/http";
import { getDeviceCodeByUserCode } from "@/lib/server/db";

export async function GET(req: Request) {
  try {
    await requireUser();
    const code = new URL(req.url).searchParams.get("code")?.trim() ?? "";
    if (!code) throw new HttpError("Missing device code.", 400);
    const row = getDeviceCodeByUserCode(code);
    if (!row) throw new HttpError("Device code not found.", 404);
    const expired = row.expires_at <= new Date().toISOString();
    return json({
      userCode: row.user_code,
      deviceName: row.device_name,
      status: expired && row.status === "pending" ? "expired" : row.status,
      expiresAt: row.expires_at,
    });
  } catch (err) {
    return handle("cli.device.info", err);
  }
}
