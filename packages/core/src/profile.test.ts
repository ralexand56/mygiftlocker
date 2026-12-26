import { describe, expect, it, vi } from "vitest";
import { avatarPath, confirmProfileSave } from "./profile";

describe("account photos", () => {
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
