import { clientIp, handle, HttpError, json, readJson } from "@/lib/server/http";
import { sha256Hex } from "@/lib/server/crypto";
import {
  addAudit,
  consumeApprovedDeviceCode,
  getUserById,
} from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";
import { createCliSession } from "@/lib/server/session";

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`cli-device-poll:${clientIp(req)}`, 120, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many poll attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req);
    const deviceCode = body.deviceCode;
    if (
      typeof deviceCode !== "string" ||
      deviceCode.length < 20 ||
      deviceCode.length > 256
    ) {
      throw new HttpError("Invalid device code.", 400);
    }

    const res = consumeApprovedDeviceCode(sha256Hex(deviceCode));
    if (res.status === "pending") {
      return json({ status: "pending" });
    }
    if (res.status === "denied") {
      return json({ status: "denied", error: "Device login denied." }, 403);
    }
    if (res.status === "expired" || !res.userId) {
      return json({ status: "expired", error: "Device code expired." }, 410);
    }

    const user = getUserById(res.userId);
    if (!user) {
      return json({ status: "expired", error: "User not found." }, 410);
    }

    const token = createCliSession(user.id);
    addAudit({
      userId: user.id,
      repoId: null,
      action: "cli.device.enroll",
      targetName: user.email,
    });

    return json({
      status: "approved",
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
      },
    });
  } catch (err) {
    return handle("cli.device.poll", err);
  }
}
