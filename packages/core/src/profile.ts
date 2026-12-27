/** The avatar lives outside the list of reference photos sent to gift suggestions. */
export function avatarPath({ identityId }: { identityId?: string }) {
  if (!identityId) throw new Error("Missing storage identity");
  return `person-photos/${identityId}/avatar/profile.jpg`;
}

/** A private locker portrait belongs to the viewer, never the linked account. */
export function lockerAvatarPath(personId: string) {
  if (!personId || personId === "self" || !/^[a-zA-Z0-9_-]+$/.test(personId)) throw new Error("Invalid locker card");
  return ({ identityId }: { identityId?: string }) => {
    if (!identityId) throw new Error("Missing storage identity");
    return `person-photos/${identityId}/avatar/people/${personId}.jpg`;
  };
}

type Confirmation = { data?: { ownerSub: string } | null; errors?: readonly { message: string }[] };
const pendingSyncs = new Map<string, Promise<void>>();

/** One deadline for lookup and write. Never start a write after a timed-out lookup. */
export async function confirmProfileSave(sub: string, ops: {
  exists: boolean;
  lookup: () => Promise<Confirmation>;
  write: (existing: boolean) => Promise<Confirmation>;
  cancel: (active: Promise<unknown>) => void;
  unconfirmed: string;
  sync: () => Promise<unknown>;
}) {
  let active: Promise<Confirmation> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(ops.unconfirmed));
      if (active) ops.cancel(active);
    }, 15_000);
  });
  async function confirm(request: Promise<Confirmation>) {
    active = request;
    const result = await Promise.race([request, deadline]);
    if (result.errors?.length) throw new Error(result.errors[0]!.message);
    return result.data;
  }
  try {
    const existing = ops.exists || !!(await confirm(ops.lookup()));
    const saved = await confirm(ops.write(existing));
    if (saved?.ownerSub !== sub) throw new Error(ops.unconfirmed);
  } finally {
    clearTimeout(timer);
  }

  // Serialize best-effort syncs so rapid edits propagate in order.
  const sync = async () => { await ops.sync(); };
  const previous = pendingSyncs.get(sub);
  const pending = (previous ? previous.then(sync) : sync()).catch(() => {});
  pendingSyncs.set(sub, pending);
  void pending.then(() => {
    if (pendingSyncs.get(sub) === pending) pendingSyncs.delete(sub);
  });
}

// Use GraphQL documents so installed builds with older Amplify model metadata
// can call the new authenticated operations without regenerating native config.
export async function connectionPhoto(
  execute: (request: { query: string; variables: Record<string, string>; authMode: "userPool" }) => Promise<unknown>,
  connectionId: string,
  jpeg?: string,
): Promise<string | null> {
  const writing = jpeg !== undefined;
  const field = writing ? "setConnectionPortrait" : "connectionPortrait";
  const query = writing
    ? "mutation SharePhoto($connectionId: ID!, $jpeg: String!) { setConnectionPortrait(connectionId: $connectionId, jpeg: $jpeg) }"
    : "query ReadPhoto($connectionId: ID!) { connectionPortrait(connectionId: $connectionId) }";
  const variables: Record<string, string> = { connectionId };
  if (writing) variables.jpeg = jpeg;
  const result = await execute({ query, variables, authMode: "userPool" }) as { data?: Record<string, unknown>; errors?: unknown[] };
  const raw = result.data?.[field];
  const value = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (result.errors?.length || !value || typeof value !== "object" || !("jpeg" in value)) throw new Error("Photo unavailable");
  if (value.jpeg === null) return null;
  if (typeof value.jpeg !== "string" || !value.jpeg.startsWith("/9j/")) throw new Error("Invalid photo");
  return "data:image/jpeg;base64," + value.jpeg;
}
