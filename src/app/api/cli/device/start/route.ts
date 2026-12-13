import { randomBytes } from "node:crypto";
import { clientIp, handle, HttpError, json, readJson } from "@/lib/server/http";
import { newSessionToken, sha256Hex } from "@/lib/server/crypto";
import { createDeviceCode } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateUserCode(): string {
  const bytes = randomBytes(4);
  let out = "RENV-";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`cli-device-start:${clientIp(req)}`, 20, 60_000);
    if (!limit.ok) {
      throw new HttpError(
        `Too many attempts. Try again in ${limit.retryAfter} seconds.`,
        429
      );
    }
    const body = await readJson(req).catch(() => ({} as Record<string, unknown>));
    const deviceName =
      typeof body.deviceName === "string" && body.deviceName.trim().length > 0
        ? body.deviceName.trim().slice(0, 80)
        : "renv-cli";

    const deviceCode = newSessionToken();
    const userCode = generateUserCode();
    const expiresIn = 600;
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    createDeviceCode({
      deviceCodeHash: sha256Hex(deviceCode),
      userCode,
      deviceName,
      expiresAt,
    });

    return json({
      deviceCode,
      userCode,
      verificationUrl: `/app/cli-auth?code=${encodeURIComponent(userCode)}`,
      expiresIn,
      interval: 2,
    });
  } catch (err) {
    return handle("cli.device.start", err);
  }
}
