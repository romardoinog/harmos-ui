import { describe, expect, it } from "vitest";

import joinClasses from "../joinClasses";

describe("joinClasses", () => {
  it.each([
    { kind: "of the package", tone: "tone-error" },
    { kind: "that the app adds", tone: "tone-brand" },
  ])("lets a later tone $kind win", ({ tone }) => {
    expect(joinClasses("tone-primary", tone)).toBe(tone);
  });
});
