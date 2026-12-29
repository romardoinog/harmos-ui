import { describe, expect, it } from "vitest";

import { isMatch } from "./createStyles";

describe("isMatch", () => {
  it.each([
    {
      label: "matches long size against short size",
      props: { size: "small" },
      state: { size: "sm" },
      expected: true,
    },
    {
      label: "matches short size against long size",
      props: { size: "sm" },
      state: { size: "small" },
      expected: true,
    },
    {
      label: "returns false when sizes differ",
      props: { size: "small" },
      state: { size: "md" },
      expected: false,
    },
    {
      label: "does not normalize size names on other props",
      props: { variant: "small" },
      state: { variant: "sm" },
      expected: false,
    },
  ])("$label", ({ props, state, expected }) => {
    expect(isMatch(props, state)).toBe(expected);
  });
});
