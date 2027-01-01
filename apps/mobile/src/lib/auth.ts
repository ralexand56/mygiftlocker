/**
 * Sign-in, same accounts as the website: a one-time email code (Cognito USER_AUTH / EMAIL_OTP) or
 * Google through Cognito's hosted page, which returns to mygiftlocker://auth. Demo mode simulates it.
 * Mirrors apps/web/lib/auth.ts.
 */
import { avatarPath, lockerAvatarPath } from "@mgl/core";
import { setMyLocale } from "@mgl/data";
import { useEffect, useSyncExternalStore } from "react";
import { backendEnabled, photosEnabled } from "./amplify";
import { currentLocale, currentTr } from "./i18n";

export interface User {
  sub: string;
  email?: string;
  picture?: string;
  name: string;
  /** False for email-code users who haven't told us their name yet. */
  hasName: boolean;
}

async function auth() {
  return import("aws-amplify/auth");
}

async function loadUser(): Promise<User | null> {
  const a = await auth();
  try {
    const u = await a.getCurrentUser();
    const attrs = await a.fetchUserAttributes().catch(() => ({}) as Record<string, string>);
    const email = attrs.email;
    const name = attrs.name?.trim();
    const picture = attrs.picture?.trim();
    return { sub: u.userId, email, picture: picture?.startsWith("https://") ? picture : undefined, name: name || email?.split("@")[0] || "You", hasName: !!name };
  } catch {
    return null;
  }
}

// One shared user state for the whole app.
let user: User | null | undefined = backendEnabled ? undefined : null;
const listeners = new Set<() => void>();
const set = (u: User | null) => {
  user = u;
  listeners.forEach((l) => l());
};
// A missing custom photo is normal. Do not delay login or replace a newer upload.
let revision = 0;
export async function reloadUser() {
  const ticket = ++revision;
  const next = await loadUser();
  if (ticket !== revision) return;
  if (next && user?.sub === next.sub && user.picture?.startsWith("data:")) next.picture = user.picture;
  set(next);
  if (!next || !photosEnabled) return;
  void readAvatar().then((picture) => {
    if (ticket === revision && user?.sub === next.sub) set({ ...user, picture });
  }).catch(() => {});
}

function imageDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid image"));
    reader.onerror = reader.onabort = () => reject(new Error("Cannot read image"));
    reader.readAsDataURL(blob);
  });
}

export async function readAvatar(cardId?: string) {
  const { downloadData } = await import("aws-amplify/storage");
  const { body } = await downloadData({ path: cardId ? lockerAvatarPath(cardId) : avatarPath }).result;
  return imageDataUrl(await body.blob());
}

export async function changeAvatar(sub: string, cardId?: string) {
  const picker = await import("expo-image-picker");
  const result = await picker.launchImageLibraryAsync({
    mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1,
  });
  if (result.canceled || user?.sub !== sub) return;
  const asset = result.assets[0];
  if (!asset) return;
  const { manipulateAsync, SaveFormat } = await import("expo-image-manipulator");
  const side = Math.min(asset.width, asset.height);
  const photo = await manipulateAsync(asset.uri, [
    { crop: { originX: Math.floor((asset.width - side) / 2), originY: Math.floor((asset.height - side) / 2), width: side, height: side } },
    { resize: { width: Math.min(side, 512) } },
  ], { compress: 0.85, format: SaveFormat.JPEG, base64: true });
  const data = await (await fetch(photo.uri)).arrayBuffer();
  const { uploadData } = await import("aws-amplify/storage");
  if (user?.sub !== sub || !photo.base64) return;
  const task = uploadData({
    path: ({ identityId }) => {
      if (user?.sub !== sub) throw new Error("Account changed");
      return (cardId ? lockerAvatarPath(cardId) : avatarPath)({ identityId });
    },
    data, options: { contentType: "image/jpeg", cacheControl: "private, no-store" },
  });
  const timer = setTimeout(() => task.cancel(), 30_000);
  try {
    await task.result;
    if (user?.sub === sub) {
      if (cardId) return "data:image/jpeg;base64," + photo.base64;
      ++revision;
      set({ ...user, picture: "data:image/jpeg;base64," + photo.base64 });
    }
  } finally {
    clearTimeout(timer);
  }
}

let started = false;
function start() {
  if (started || !backendEnabled) return;
  started = true;
  void reloadUser();
  void import("aws-amplify/utils").then(({ Hub }) =>
    Hub.listen("auth", ({ payload }) => {
      void reloadUser();
      if (payload.event === "signedIn" || payload.event === "signInWithRedirect") void setMyLocale(currentLocale());
    }),
  );
}

/** Current user: undefined while loading, null when signed out. */
export function useUser(): User | null | undefined {
  useEffect(start, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => user,
  );
}

export async function signInWithGoogle(): Promise<void> {
  if (!backendEnabled) return set({ sub: "me", name: "Google user", hasName: true });
  const a = await auth();
  await a.signInWithRedirect({ provider: "Google" });
}

export async function signInWithApple(): Promise<void> {
  if (!backendEnabled) return set({ sub: "me", name: "Apple user", hasName: true });
  const a = await auth();
  await a.signInWithRedirect({ provider: "Apple" });
}

export type EmailStep = "code-sent" | "signed-in";
const errName = (e: unknown) => (e as { name?: string }).name;

/** The email trigger refused to send: this address got too many codes (amplify/functions/auth-message). */
export const isTooManyCodes = (e: unknown) => String((e as { message?: unknown })?.message ?? "").includes("TOO_MANY_CODES");
const lang = () => ({ locale: currentLocale() });
let pendingSignUp: string | null = null;

/**
 * App-store review account. Store reviewers can't receive our emailed codes, so this one address
 * signs in with a fixed 6-digit code instead: the app sends it as the account's Cognito password
 * (prefixed to meet the password policy). No email is sent for it. The account holds demo data
 * only; set its code with scripts/set-review-code.sh (never commit the code).
 */
export const REVIEW_EMAIL = "play-review@mygiftlockers.com";
const reviewPassword = (code: string) => `Mgl-review-${code}`;
let pendingReview: string | null = null;

/**
 * Step 1: signs up new users or signs in existing ones; Cognito emails a code either way.
 * Sign-up goes first because the pool hides unknown users at sign-in (see web lib/auth.ts).
 */
export async function startEmailSignIn(email: string): Promise<EmailStep> {
  const username = email.trim().toLowerCase();
  if (!backendEnabled) {
    set({ sub: "me", email: username, name: username.split("@")[0] ?? username, hasName: false });
    return "signed-in";
  }
  const a = await auth();
  pendingSignUp = null;
  pendingReview = null;
  if (username === REVIEW_EMAIL) {
    pendingReview = username;
    return "code-sent";
  }
  try {
    const res = await a.signUp({ username, options: { userAttributes: { email: username }, autoSignIn: { authFlowType: "USER_AUTH" }, clientMetadata: lang() } });
    if (res.isSignUpComplete) return "signed-in";
    pendingSignUp = username;
    return "code-sent";
  } catch (e) {
    if (errName(e) !== "UsernameExistsException") throw e;
  }
  try {
    const res = await a.signIn({ username, options: { authFlowType: "USER_AUTH", preferredChallenge: "EMAIL_OTP", clientMetadata: lang() } });
    return res.isSignedIn ? "signed-in" : "code-sent";
  } catch (e) {
    if (errName(e) !== "UserNotConfirmedException") throw e;
    await a.resendSignUpCode({ username, options: { clientMetadata: lang() } });
    pendingSignUp = username;
    return "code-sent";
  }
}

/** Step 2: the 6-digit code from the email. */
export async function confirmEmailCode(code: string): Promise<void> {
  const a = await auth();
  const c = code.trim();
  if (pendingReview) {
    const res = await a
      .signIn({ username: pendingReview, password: reviewPassword(c), options: { authFlowType: "USER_AUTH", preferredChallenge: "PASSWORD_SRP" } })
      .catch((e) => {
        throw errName(e) === "NotAuthorizedException" ? new Error(currentTr()("errors.badCode")) : e;
      });
    if (!res.isSignedIn) throw new Error(currentTr()("errors.badCode"));
    pendingReview = null;
  } else if (pendingSignUp) {
    const username = pendingSignUp;
    await a.confirmSignUp({ username, confirmationCode: c });
    pendingSignUp = null;
    try {
      await a.autoSignIn();
    } catch {
      await a.signIn({ username, options: { authFlowType: "USER_AUTH", preferredChallenge: "EMAIL_OTP", clientMetadata: lang() } });
      throw new Error(currentTr()("errors.emailVerified"));
    }
  } else {
    const res = await a.confirmSignIn({ challengeResponse: c });
    if (!res.isSignedIn) throw new Error(currentTr()("errors.badCode"));
  }
  await reloadUser();
}

export async function saveDisplayName(name: string): Promise<void> {
  const clean = name.trim().slice(0, 80);
  if (!clean) throw new Error(currentTr()("errors.enterName"));
  if (!backendEnabled) return set({ ...(user ?? { sub: "me" }), name: clean, hasName: true } as User);
  await (await auth()).updateUserAttributes({ userAttributes: { name: clean } });
  await reloadUser();
}

/** True when the signed-in user is in the Cognito "admins" group (they edit Picks on the website). */
export async function isAdmin(): Promise<boolean> {
  if (!backendEnabled) return false;
  try {
    const groups = (await (await auth()).fetchAuthSession()).tokens?.accessToken.payload["cognito:groups"];
    return Array.isArray(groups) && groups.includes("admins");
  } catch {
    return false;
  }
}

export async function signOut(): Promise<void> {
  if (backendEnabled) await (await auth()).signOut();
  ++revision;
  set(null);
}
