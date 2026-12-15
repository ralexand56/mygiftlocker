/**
 * Writes the code emails Cognito sends (new-account confirmation and passwordless
 * sign-in) in the person's language:
 *   1. the language the site passed with the request (clientMetadata.locale), else
 *   2. the language saved for their reminder emails (ReminderSettings.locale), else
 *   3. English.
 * A failing trigger would block sign-in, so every problem falls back to English.
 *
 * It also caps how many codes one address can get (CODE_CAPS), so a bot or a test robot
 * hammering "send code" can't flood an inbox or hurt our sending reputation. Throwing stops
 * Cognito from sending; the apps show "too many codes" (they look for TOO_MANY_CODES).
 * If the count can't be read in time, the code is sent anyway: never lock real people out.
 */
import { createHash } from "node:crypto";
import { getAmplifyDataClientConfig } from "@aws-amplify/backend/function/runtime";
import { createTr, isLocale, type Locale } from "@mgl/core";
import { CORE_CATALOGS } from "@mgl/core/catalogs";
import { env } from "$amplify/env/auth-message";
import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../../data/resource";

type CustomMessageEvent = {
  triggerSource: string;
  request: {
    codeParameter?: string;
    userAttributes?: Record<string, string>;
    clientMetadata?: Record<string, string>;
  };
  response: { emailSubject?: string | null; emailMessage?: string | null; smsMessage?: string | null };
};

let client: ReturnType<typeof generateClient<Schema>> | null = null;
async function data() {
  if (!client) {
    const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
    Amplify.configure(resourceConfig, libraryOptions);
    client = generateClient<Schema>({ authMode: "iam" });
  }
  return client;
}

/** The saved reminder-email language, if any; gives up after ~2s so Cognito never times out. */
async function savedLocale(sub: string | undefined): Promise<string | undefined> {
  if (!sub) return undefined;
  const lookup = (async () => (await (await data()).models.ReminderSettings.get({ ownerSub: sub })).data?.locale ?? undefined)();
  const timeout = new Promise<undefined>((r) => setTimeout(() => r(undefined), 2000));
  return Promise.race([lookup, timeout]).catch(() => undefined);
}

/** Codes one address may get: at most `max` in each window. */
const CODE_CAPS = [
  { window: "hour", max: 5 },
  { window: "day", max: 10 },
] as const;
const TOO_MANY_CODES = "TOO_MANY_CODES";
/** Owner of the counter rows: no Cognito user has this sub, so nobody can read them. */
const COUNTER_OWNER = "auth-code-cap";

/** Counts this code against the caps; false when the address is over one of them. */
async function underCodeCap(email: string): Promise<boolean> {
  const db = await data();
  const key = createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);
  const now = new Date().toISOString();
  const rows = CODE_CAPS.map((c) => ({ ...c, id: `code#${key}#${c.window === "hour" ? now.slice(0, 13) : now.slice(0, 10)}` }));
  const counts = await Promise.all(rows.map(async (r) => (await db.models.SendUsage.get({ id: r.id })).data?.count ?? null));
  if (rows.some((r, i) => (counts[i] ?? 0) >= r.max)) return false;
  await Promise.all(
    rows.map((r, i) =>
      counts[i] === null
        ? db.models.SendUsage.create({ id: r.id, ownerSub: COUNTER_OWNER, count: 1 })
        : db.models.SendUsage.update({ id: r.id, count: (counts[i] ?? 0) + 1 }),
    ),
  );
  return true;
}

/** The cap check, giving up (and allowing the code) after ~2s so Cognito never times out. */
async function allowCode(email: string | undefined): Promise<boolean> {
  if (!email) return true;
  const timeout = new Promise<boolean>((r) => setTimeout(() => r(true), 2000));
  return Promise.race([underCodeCap(email), timeout]).catch((e) => {
    console.warn("code cap check failed", e instanceof Error ? e.message : e);
    return true;
  });
}

const KINDS: Record<string, "signUp" | "signIn"> = {
  CustomMessage_SignUp: "signUp",
  CustomMessage_ResendCode: "signUp",
  CustomMessage_Authentication: "signIn",
};

export const handler = async (event: CustomMessageEvent) => {
  const kind = KINDS[event.triggerSource];
  const code = event.request.codeParameter;
  if (!kind || !code) return event; // other messages keep Cognito's defaults
  const asked = event.request.clientMetadata?.locale;
  const [allowed, chosen] = await Promise.all([
    allowCode(event.request.userAttributes?.email),
    (async () => (isLocale(asked) ? asked : await savedLocale(event.request.userAttributes?.sub)))().catch((e) => {
      console.warn("locale lookup failed", e instanceof Error ? e.message : e);
      return undefined;
    }),
  ]);
  if (!allowed) {
    console.warn("code cap reached", event.triggerSource);
    throw new Error(TOO_MANY_CODES);
  }
  const locale: Locale = isLocale(chosen) ? chosen : "en";
  const t = createTr(locale, CORE_CATALOGS[locale]);
  event.response.emailSubject = t("authEmail.subject");
  event.response.emailMessage = t(`authEmail.${kind}`, { code });
  return event;
};
