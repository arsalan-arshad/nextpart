import { describe, expect, it } from "vitest";
import { checkPublishable } from "./publish";
import { applyOrder, repack } from "./reorder";

describe("checkPublishable", () => {
  it("passes with handle, slug and a part", () => {
    expect(checkPublishable({ ownerHandle: "pallet", slug: "s-1", partCount: 1 })).toBeNull();
  });
  it("blocks without a handle", () => {
    expect(checkPublishable({ ownerHandle: null, slug: "s-1", partCount: 2 })?.code).toBe(
      "PUBLISH_NEEDS_HANDLE",
    );
  });
  it("blocks without a slug", () => {
    expect(checkPublishable({ ownerHandle: "pallet", slug: "", partCount: 2 })?.code).toBe(
      "PUBLISH_NEEDS_SLUG",
    );
  });
  it("blocks with zero parts", () => {
    expect(checkPublishable({ ownerHandle: "pallet", slug: "s-1", partCount: 0 })?.code).toBe(
      "PUBLISH_NEEDS_PART",
    );
  });
});

describe("reorder", () => {
  const parts = [
    { id: "a", position: 1 },
    { id: "b", position: 3 },
    { id: "c", position: 7 },
  ];
  it("repack closes gaps in order", () => {
    expect(repack(parts).map((p) => [p.id, p.position])).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 3],
    ]);
  });
  it("applyOrder assigns 1..n", () => {
    expect(applyOrder(parts, ["c", "a", "b"]).map((p) => [p.id, p.position])).toEqual([
      ["c", 1],
      ["a", 2],
      ["b", 3],
    ]);
  });
  it.each([[["a", "b"]], [["a", "a", "b"]], [["a", "b", "x"]]])("applyOrder rejects %j", (ids) => {
    expect(() => applyOrder(parts, ids)).toThrowError(
      expect.objectContaining({ code: "REORDER_MISMATCH" }),
    );
  });
});
