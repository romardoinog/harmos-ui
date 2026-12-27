import { describe, expect, it } from "vitest";

import getResponsiveVars from "../getResponsiveVars";

const vars = (xs: string, sm: string, md: string, lg: string, xl: string) => ({
  "--gap-xs": xs,
  "--gap-sm": sm,
  "--gap-md": md,
  "--gap-lg": lg,
  "--gap-xl": xl,
});

describe("getResponsiveVars", () => {
  it.each([
    {
      title: "a plain value in all five",
      value: 2,
      expected: vars("2px", "2px", "2px", "2px", "2px"),
    },
    {
      title: "a plain 0 in all five",
      value: 0,
      expected: vars("0px", "0px", "0px", "0px", "0px"),
    },
    {
      title: "each gap from the next smaller breakpoint",
      value: { xs: 1, md: 3 },
      expected: vars("1px", "1px", "3px", "3px", "3px"),
    },
    {
      title: "the first given value below it",
      value: { md: 3, xl: 5 },
      expected: vars("3px", "3px", "3px", "3px", "5px"),
    },
    {
      title: "0 as a real value in an object",
      value: { xs: 2, md: 0 },
      expected: vars("2px", "2px", "0px", "0px", "0px"),
    },
  ])("fills $title", ({ value, expected }) => {
    const toPx = (size: number) => `${size}px`;

    expect(getResponsiveVars("gap", value, toPx)).toEqual(expected);
  });

  it.each([
    {
      title: "the breakpoints below the first given one with it",
      value: { md: 3 },
      expected: vars("0px", "0px", "3px", "3px", "3px"),
    },
    {
      title: "a plain value in all five and ignores it",
      value: 2,
      expected: vars("2px", "2px", "2px", "2px", "2px"),
    },
  ])("with a fourth argument, fills $title", ({ value, expected }) => {
    const toPx = (size: number) => `${size}px`;

    expect(getResponsiveVars("gap", value, toPx, 0)).toEqual(expected);
  });

  it("takes string values", () => {
    const result = getResponsiveVars(
      "gap",
      { xs: "a", lg: "b" },
      (size: string) => size,
    );

    expect(result).toEqual(vars("a", "a", "a", "b", "b"));
  });

  it("returns no variables for an empty object", () => {
    expect(getResponsiveVars("gap", {}, String)).toEqual({});
  });
});
