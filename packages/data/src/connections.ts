/**
 * Connections for the app: ask someone to connect (by link and email), the request inbox, and
 * accepting one. Same operations as apps/web/lib/connections.ts (backend only).
 */
import { DEFAULT_SHARES, cleanShares, type ConnectionShares, type Person } from "@mgl/core";
import { api, parseJson, t, unwrap } from "./client";

export interface ConnectRequest {
  /** The connect link's id: /connect/<id>. */
  id: string;
  fromName: string;
  twoWay: boolean;
  at: string;
}

export interface SharingWith {
  id: string;
  ownerName: string;
  shares: ConnectionShares;
}

/** A connect link for the person on this card; shareBack offers my own profile in return. Returns its id. */
export async function askToConnect(person: Person, ownerSub: string, fromName: string, shareBack?: ConnectionShares): Promise<string> {
  const { data, errors } = await api().models.Invite.create({
    ownerSub,
    fromName,
    toName: person.name,
    ask: JSON.stringify({ sizes: true, favorites: true, dates: true, address: false, kids: false }),
    status: "pending",
    purpose: "connect",
    targetProfileId: person.id,
    shareBack: shareBack ? JSON.stringify(shareBack) : undefined,
  });
  if (!data) throw new Error(errors?.[0]?.message ?? t("errors.createLink"));
  return data.id;
}

/**
 * A "Connect with me" code: a connect link with no card behind it, for a QR code shown in person.
 * Everyone who scans it within OPEN_CONNECT_HOURS gets their own card in my locker; shareBack
 * offers my profile in return. Returns its id.
 */
export async function makeConnectCode(ownerSub: string, fromName: string, shareBack: ConnectionShares = DEFAULT_SHARES): Promise<string> {
  const { data, errors } = await api().models.Invite.create({
    ownerSub,
    fromName,
    ask: JSON.stringify({ sizes: true, favorites: true, dates: true, address: false, kids: false }),
    status: "pending",
    purpose: "connect",
    shareBack: JSON.stringify(shareBack),
  });
  if (!data) throw new Error(errors?.[0]?.message ?? t("errors.createLink"));
  return data.id;
}

export const connectUrl = (id: string, origin = "https://www.mygiftlockers.com") => `${origin}/connect/${id}`;

/** Emails the request. The answer is the same whether or not the address has an account. */
export async function sendConnectRequest(inviteId: string, email: string, locale: string): Promise<void> {
  unwrap(await api().mutations.sendConnectRequest({ inviteId, email: email.trim(), locale }));
}

export async function listConnectRequests(): Promise<ConnectRequest[]> {
  return unwrap<{ requests: ConnectRequest[] }>(await api().queries.myConnectRequests()).requests;
}

export async function declineConnectRequest(id: string): Promise<void> {
  unwrap(await api().mutations.declineConnectRequest({ inviteId: id }));
}

/** Link my own profile to their card. addBack: also keep theirs in my locker (on a new card). */
export async function acceptConnectRequest(inviteId: string, shares: ConnectionShares, addBack: boolean): Promise<{ ownerName: string; backProfileId?: string | null }> {
  return unwrap(await api().mutations.connectProfile({ inviteId, shares: JSON.stringify(shares), addBack }));
}

/** People whose lockers get my profile updates. */
export async function listSharingWith(mySub: string): Promise<SharingWith[]> {
  const { data } = await api().models.Connection.listConnectionByMemberSub({ memberSub: mySub }, { limit: 200 });
  return data
    .filter((c) => c.status === "active")
    .map((c) => ({ id: c.id, ownerName: c.ownerName ?? t("common.someone"), shares: cleanShares(parseJson(c.shares ?? "{}")) }));
}

/** Push my profile to everyone I'm connected with. Call after saving it. */
export async function syncMyProfile(): Promise<void> {
  unwrap(await api().mutations.syncMyProfile());
}
