import { initializeApp, type FirebaseApp } from "@firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GithubAuthProvider,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type Auth,
} from "@firebase/auth";

/**
 * Firebase client (identity only). Firebase proves who you are; it
 * never sees vault keys or secret values. After any sign-in we exchange
 * the ID token for our hashed app session cookie (server-verified).
 */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "",
};

export const firebaseConfigured = Boolean(config.apiKey && config.projectId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function getFirebaseAuth(): Auth {
  if (!firebaseConfigured) {
    throw new Error(
      "Firebase is not configured. Set NEXT_PUBLIC_FIREBASE_* in .env.local."
    );
  }
  if (!app) app = initializeApp(config);
  if (!auth) auth = getAuth(app);
  return auth;
}

export function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in instead.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in popup was closed. Try again.";
    case "auth/popup-blocked":
      return "Sign-in popup was blocked by your browser. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication settings.";
    case "auth/internal-error":
      return "Authentication provider failed to load. Refresh the page and try again.";
    case "auth/account-exists-with-different-credential":
      return "That email is already registered with a different sign-in method. Sign in with email and password instead.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled for this project yet.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/expired-action-code":
      return "That sign-in link has expired. Request a new one.";
    case "auth/invalid-action-code":
      return "That sign-in link is invalid or already used. Request a new one.";
    default:
      if (!code && err instanceof Error && err.message) {
        return err.message;
      }
      return "Sign-in failed. Try again.";
  }
}

/** Exchange the current Firebase user's ID token for an app session. */
export async function establishSession(): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Not signed in.");
  const idToken = await user.getIdToken();
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(data?.error ?? "Could not start your session.");
  }
}

export async function signInEmail(email: string, password: string) {
  const userCred = await signInWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password
  );
  await establishSession();
  return userCred.user;
}

export async function signUpEmail(email: string, password: string) {
  const userCred = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password
  );
  await establishSession();
  return userCred.user;
}

export async function signInGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const userCred = await signInWithPopup(getFirebaseAuth(), provider);
  await establishSession();
  return userCred.user;
}

export async function signInGitHub() {
  const provider = new GithubAuthProvider();
  const userCred = await signInWithPopup(getFirebaseAuth(), provider);
  await establishSession();
  return userCred.user;
}

const EMAIL_LINK_KEY = "renv-email-for-signin";

export async function sendMagicLink(email: string): Promise<void> {
  await sendSignInLinkToEmail(getFirebaseAuth(), email, {
    url: `${window.location.origin}/login`,
    handleCodeInApp: true,
  });
  try {
    window.localStorage.setItem(EMAIL_LINK_KEY, email);
  } catch {
    /* private mode: completion will prompt */
  }
}

/** Returns true when an email-link sign-in was completed from the URL. */
export async function completeMagicLink(): Promise<boolean> {
  const auth = getFirebaseAuth();
  const href = window.location.href;
  if (!isSignInWithEmailLink(auth, href)) return false;
  let email: string | null = null;
  try {
    email = window.localStorage.getItem(EMAIL_LINK_KEY);
  } catch {
    /* ignore */
  }
  if (!email) {
    email = window.prompt("Confirm your email to finish signing in");
  }
  if (!email) return false;
  await signInWithEmailLink(auth, email, href);
  try {
    window.localStorage.removeItem(EMAIL_LINK_KEY);
  } catch {
    /* ignore */
  }
  await establishSession();
  return true;
}

export async function signOutFirebase(): Promise<void> {
  if (auth) await signOut(auth);
}
