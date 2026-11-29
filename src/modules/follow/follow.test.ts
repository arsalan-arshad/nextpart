import { describe, expect, it } from "vitest";
import { parseFollowEmail } from "./email";
import { canConfirm, followState, shouldNotifyNewPart, subscribeAction } from "./state";
import { signUnsubscribeToken, verifyUnsubscribeToken } from "./unsubscribe-token";

const now = new Date();
const pending = { confirmedAt: null, unsubscribedAt: null };
const confirmed = { confirmedAt: now, unsubscribedAt: null };
const gone = { confirmedAt: now, unsubscribedAt: now };

describe("follow state machine", () => {
  it("derives state", () => {
    expect(followState(pending)).toBe("pending");
    expect(followState(confirmed)).toBe("confirmed");
    expect(followState(gone)).toBe("unsubscribed");
    expect(followState({ confirmedAt: null, unsubscribedAt: now })).toBe("unsubscribed");
  });
  it("only confirmed followers get new-part mail", () => {
    expect(shouldNotifyNewPart(pending)).toBe(false);
    expect(shouldNotifyNewPart(confirmed)).toBe(true);
    expect(shouldNotifyNewPart(gone)).toBe(false);
  });
  it("only pending follows can be confirmed", () => {
    expect(canConfirm(pending)).toBe(true);
    expect(canConfirm(confirmed)).toBe(false);
    expect(canConfirm(gone)).toBe(false);
  });
  it("maps a repeat submit to the right action", () => {
    expect(subscribeAction(null)).toBe("create");
    expect(subscribeAction("pending")).toBe("resend_confirm");
    expect(subscribeAction("unsubscribed")).toBe("resubscribe");
    expect(subscribeAction("confirmed")).toBe("noop");
  });
});

describe("unsubscribe token", () => {
  const id = "0b8c1f0e-4a6d-4a52-9a0e-6a1f3c2d4e5f";
  it("round-trips and rejects tampering or another secret", () => {
    const t = signUnsubscribeToken(id, "s1");
    expect(verifyUnsubscribeToken(t, "s1")).toBe(id);
    expect(verifyUnsubscribeToken(t, "s2")).toBeNull();
    expect(verifyUnsubscribeToken(`${id}.x${t.slice(id.length + 2)}`, "s1")).toBeNull();
    expect(
      verifyUnsubscribeToken(`${id.replace("0b8c", "1b8c")}.${t.split(".")[1]}`, "s1"),
    ).toBeNull();
  });
  it.each(["", "nope", ".", "a.b", `${id}.`])("rejects malformed %j", (t) => {
    expect(verifyUnsubscribeToken(t, "s1")).toBeNull();
  });
});

describe("parseFollowEmail", () => {
  it("normalises valid addresses", () => {
    expect(parseFollowEmail("  Foo@Example.COM ")).toEqual({ ok: true, email: "foo@example.com" });
  });
  it.each(["", "nope", "a@b", "a b@c.com", `${"x".repeat(250)}@e.com`, 5, null])(
    "rejects %j",
    (v) => {
      expect(parseFollowEmail(v).ok).toBe(false);
    },
  );
});
