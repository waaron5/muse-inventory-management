import { describe, expect, it } from "vitest";
import { showsOn } from "./shows";

describe("showsOn", () => {
  it("shows Shows everywhere but the public demo (ADR 0018)", () => {
    expect(showsOn({})).toBe(true);
    expect(showsOn({ VERCEL: "1" })).toBe(true);
    expect(showsOn({ DEMO_MODE: "1" })).toBe(false);
  });
});
