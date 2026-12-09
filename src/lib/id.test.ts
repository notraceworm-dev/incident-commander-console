import { describe, expect, it, vi } from "vitest";
import { createId } from "./id";

describe("createId", () => {
  it("uses randomUUID when available", () => {
    expect(createId("evt")).toMatch(/^evt-/);
    expect(createId()).not.toBe(createId());
  });

  it("falls back when crypto has no randomUUID", () => {
    vi.stubGlobal("crypto", {});
    expect(createId("act")).toMatch(/^act-[a-z0-9]+-/);
    vi.unstubAllGlobals();
  });
});
