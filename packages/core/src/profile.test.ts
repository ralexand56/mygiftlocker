import { describe, expect, it, vi } from "vitest";
import { avatarPath, connectionPhoto, lockerAvatarPath, confirmProfileSave } from "./profile";

describe("account photos", () => {
  it("isolates locker portraits by viewer and card, separately from the account photo", () => {
    const viewer = { identityId: "one" };
    const path = lockerAvatarPath("p_123")(viewer);
    expect(path).toBe("person-photos/one/avatar/people/p_123.jpg");
    expect(path).not.toBe(avatarPath(viewer));
    expect(path).not.toBe(lockerAvatarPath("p_123")({ identityId: "two" }));
    expect(path).not.toBe(lockerAvatarPath("p_456")(viewer));
    expect(() => lockerAvatarPath("p_123")({})).toThrow();
    for (const id of ["", "self", "../profile", "a/b"]) expect(() => lockerAvatarPath(id)).toThrow();
  });

  it("uses one replacement key per private identity outside the gift references", () => {
    expect(avatarPath({ identityId: "one" })).toBe("person-photos/one/avatar/profile.jpg");
    expect(avatarPath({ identityId: "two" })).not.toBe(avatarPath({ identityId: "one" }));
    expect(() => avatarPath({})).toThrow();
  });
});

function operations() {
  return {
    exists: true,
    lookup: vi.fn(async () => ({ data: null })),
    write: vi.fn(async (_existing: boolean) => ({ data: { ownerSub: "me" } })),
    sync: vi.fn(async () => {}),
    cancel: vi.fn(),
    unconfirmed: "No confirmation",
  };
}

describe("profile save", () => {
  it("does not block confirmed edits on connection sync", async () => {
    const ops = operations();
    let finish!: () => void;
    ops.sync.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
    await confirmProfileSave("me", ops);
    expect(ops.lookup).not.toHaveBeenCalled();
    expect(ops.write).toHaveBeenCalledWith(true);
    expect(ops.sync).toHaveBeenCalledOnce();
    finish();
  });

  it("only creates after checking for an existing profile", async () => {
    const ops = operations();
    await confirmProfileSave("me", { ...ops, exists: false });
    expect(ops.write).toHaveBeenCalledWith(false);
  });

  it("never syncs a rejected write", async () => {
    const ops = operations();
    ops.write.mockRejectedValue(new Error("offline"));
    await expect(confirmProfileSave("me", ops)).rejects.toThrow("offline");
    expect(ops.sync).not.toHaveBeenCalled();
  });

  it("cancels stalled lookups and ignores late results", async () => {
    vi.useFakeTimers();
    try {
      const ops = operations();
      let finish!: () => void;
      ops.lookup.mockImplementation(() => new Promise(resolve => { finish = () => resolve({ data: null }); }));
      const save = confirmProfileSave("me", { ...ops, exists: false });
      vi.advanceTimersByTime(15_000);
      await expect(save).rejects.toThrow("No confirmation");
      finish();
      await Promise.resolve();
      expect(ops.cancel).toHaveBeenCalledOnce();
      expect(ops.write).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("connection portraits", () => {
  it("uses signed-in queries and only writes when asked", async () => {
    const request = vi.fn().mockResolvedValueOnce({ data: { connectionPortrait: '{"jpeg":null}' } })
      .mockResolvedValueOnce({ data: { setConnectionPortrait: { jpeg: "/9j/2Q==" } } })
      .mockResolvedValueOnce({ data: { setConnectionPortrait: { jpeg: null } } });
    expect(await connectionPhoto(request, "link")).toBeNull();
    expect(request).toHaveBeenCalledWith({ authMode: "userPool", variables: { connectionId: "link" }, query: expect.stringMatching(/^query /) });
    expect(await connectionPhoto(request, "link", "/9j/2Q==")).toBe("data:image/jpeg;base64,/9j/2Q==");
    expect(await connectionPhoto(request, "link", "remove")).toBeNull();
    expect(request).toHaveBeenLastCalledWith({ authMode: "userPool", variables: { connectionId: "link", jpeg: "remove" }, query: expect.stringMatching(/^mutation /) });
  });
  it("rejects authorization errors and remote image URLs", async () => {
    for (const result of [{ errors: [{}] }, { data: { connectionPortrait: { error: "ended" } } }, { data: { connectionPortrait: { jpeg: "https://example.org" } } }])
      await expect(connectionPhoto(async () => result, "link")).rejects.toThrow();
  });
});
