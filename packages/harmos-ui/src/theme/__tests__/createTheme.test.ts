import { describe, expect, it } from "vitest";

import createTheme, { type ThemeOptions } from "../createTheme";

const classNames = (value: string | undefined) =>
  (value ?? "").split(" ").filter(Boolean);

const first: ThemeOptions = {
  components: {
    Button: {
      defaultProps: {
        color: "error",
        size: "small",
        style: { color: "red" },
      },
      classes: { root: "p-2 text-sm", startIcon: "mr-1" },
      variants: [
        { props: { variant: "outlined" }, classes: { root: "border-2" } },
      ],
    },
  },
};

const second: ThemeOptions = {
  components: {
    Button: {
      defaultProps: { size: "large", style: { margin: 1 } },
      classes: { root: "p-4", endIcon: "ml-1" },
      variants: [
        { props: { variant: "contained" }, classes: { root: "border-4" } },
      ],
    },
  },
};

describe("createTheme", () => {
  it("returns a theme with no components without options", () => {
    expect(createTheme()).toEqual({ components: {} });
  });

  it("merges defaultProps shallowly, and the later value wins", () => {
    const theme = createTheme(first, second);

    expect(theme.components.Button?.defaultProps).toEqual({
      color: "error",
      size: "large",
      style: { margin: 1 },
    });
  });

  it("joins the classes of each slot and drops the earlier conflicting class", () => {
    const classes = createTheme(first, second).components.Button?.classes;

    expect(classNames(classes?.root)).toContain("p-4");
    expect(classNames(classes?.root)).toContain("text-sm");
    expect(classNames(classes?.root)).not.toContain("p-2");
    expect(classNames(classes?.startIcon)).toContain("mr-1");
    expect(classNames(classes?.endIcon)).toContain("ml-1");
  });

  it("concatenates variants, earlier options first", () => {
    const theme = createTheme(first, second);

    expect(theme.components.Button?.variants).toEqual([
      { props: { variant: "outlined" }, classes: { root: "border-2" } },
      { props: { variant: "contained" }, classes: { root: "border-4" } },
    ]);
  });

  it("keeps a component that the later options do not name", () => {
    const theme = createTheme(first, {}, { components: {} });

    expect(theme.components.Button?.defaultProps).toEqual({
      color: "error",
      size: "small",
      style: { color: "red" },
    });
  });

  it("does not change its arguments", () => {
    const firstBefore = structuredClone(first);
    const secondBefore = structuredClone(second);

    createTheme(first, second);

    expect(first).toEqual(firstBefore);
    expect(second).toEqual(secondBefore);
  });
});
