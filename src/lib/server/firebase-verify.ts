import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { HttpError } from "./http";

/**
 * Verifies Firebase ID tokens offline against Google's Secure Token JWKS.
 * No firebase-admin dependency (avoids the gRPC supply chain); issuer and
 * audience are pinned to our project.
 */
const jwks = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
  )
);

export interface VerifiedIdentity {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export async function verifyIdToken(token: string): Promise<VerifiedIdentity> {
  const projectId =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "theremoteenv";
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
      clockTolerance: 30,
    });
    const uid = typeof payload.sub === "string" ? payload.sub : null;
    if (!uid) throw new Error("missing sub");
    return {
      uid,
      email: typeof payload.email === "string" ? payload.email : null,
      displayName:
        typeof payload.name === "string" ? payload.name : null,
    };
  } catch (err) {
    console.error(
      "firebase.verifyIdToken failed:",
      err instanceof Error ? `${err.name}: ${err.message}` : "unknown"
    );
    throw new HttpError("Invalid sign-in token.", 401);
  }
}
