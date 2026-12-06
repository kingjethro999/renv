import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getSessionUser } from "./session";

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new HttpError("Sign in to continue.", 401);
  return user;
}

function isAllowedOrigin(candidate: string, reqUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  try {
    allowed.add(new URL(reqUrl).origin);
  } catch {
    /* ignore malformed req.url */
  }
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).origin);
    } catch {
      /* ignore malformed site url */
    }
  }
  if (allowed.has(parsed.origin)) return true;
  if (
    process.env.NODE_ENV !== "production" &&
    parsed.protocol === "http:" &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
  ) {
    return true;
  }
  return false;
}

/**
 * Defense-in-depth CSRF check for state-changing endpoints (zelthia
 * pattern): rejects cross-origin browser requests even with cookies.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (origin) {
    if (!isAllowedOrigin(origin, req.url)) {
      throw new HttpError("Cross-origin request rejected.", 403);
    }
    return;
  }
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "none"
  ) {
    throw new HttpError("Cross-origin request rejected.", 403);
  }
  const referer = req.headers.get("referer");
  if (referer && !isAllowedOrigin(referer, req.url)) {
    throw new HttpError("Cross-origin request rejected.", 403);
  }
}

export function assertJson(req: Request): void {
  const ct = (req.headers.get("content-type") ?? "").toLowerCase();
  if (!ct.includes("application/json")) {
    throw new HttpError("Content-Type must be application/json.", 415);
  }
}

export async function readJson(
  req: Request
): Promise<Record<string, unknown>> {
  assertJson(req);
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    /* handled below */
  }
  throw new HttpError("Send a JSON body.", 400);
}

export function handle(where: string, err: unknown) {
  unstable_rethrow(err);
  if (err instanceof HttpError) return json({ error: err.message }, err.status);
  console.error(`${where} failed`, err);
  return json(
    { error: "Something went wrong on our side. Try again in a moment." },
    503
  );
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim();
  return first || req.headers.get("x-real-ip") || "unknown";
}
