import { type ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Grid from "../Grid";

afterEach(cleanup);

const rootClasses = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!root) throw new Error("no root element");
  return [...root.classList];
};

const BREAKPOINT_PREFIX = /^(sm|md|lg|xl):/;

describe("Grid classes", () => {
  it("has the responsive classes as a container", () => {
    const classes = rootClasses(<Grid container />);

    expect(classes).toContain("responsive-columns");
    expect(classes).toContain("responsive-gap");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });

  it.each([
    {
      className: "grid-cols-3 gap-2",
      removed: ["responsive-columns", "responsive-gap"],
      kept: [],
    },
    {
      className: "grid-cols-3",
      removed: ["responsive-columns"],
      kept: ["responsive-gap"],
    },
    {
      className: "gap-2",
      removed: ["responsive-gap"],
      kept: ["responsive-columns"],
    },
  ])("lets className $className win", ({ className, removed, kept }) => {
    const classes = rootClasses(<Grid container className={className} />);

    expect(classes).toEqual(
      expect.arrayContaining([...className.split(" "), ...kept]),
    );
    for (const name of removed) expect(classes).not.toContain(name);
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });

  it("has no class with a breakpoint prefix as an item", () => {
    const classes = rootClasses(<Grid size={{ xs: 12, md: 6 }} />);

    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });
});

const rootStyle = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!(root instanceof HTMLElement)) throw new Error("no root element");
  return root.style;
};

describe("Grid offset", () => {
  it.each([
    {
      title: "no offset below the first given breakpoint",
      size: { xs: 12, md: 8 },
      offset: { md: 2 },
      expected: {
        xs: "auto / span 12",
        sm: "auto / span 12",
        md: "3 / span 8",
        lg: "3 / span 8",
        xl: "3 / span 8",
      },
    },
    {
      title: "a plain offset at every width",
      size: 6,
      offset: 3,
      expected: {
        xs: "4 / span 6",
        sm: "4 / span 6",
        md: "4 / span 6",
        lg: "4 / span 6",
        xl: "4 / span 6",
      },
    },
    {
      title: "each given offset from its breakpoint",
      size: { xs: 12, md: 8 },
      offset: { xs: 1, md: 2 },
      expected: { xs: "2 / span 12", md: "3 / span 8" },
    },
  ])("has $title", ({ size, offset, expected }) => {
    const style = rootStyle(<Grid size={size} offset={offset} />);

    const columns = Object.fromEntries(
      Object.keys(expected).map((breakpoint) => [
        breakpoint,
        style.getPropertyValue(`--column-${breakpoint}`),
      ]),
    );

    expect(columns).toEqual(expected);
  });
});

const BREAKPOINTS = ["xs", "sm", "md", "lg", "xl"];

const variables = (ui: ReactElement, property: string) => {
  const style = rootStyle(ui);
  return BREAKPOINTS.map((breakpoint) =>
    style.getPropertyValue(`--${property}-${breakpoint}`),
  );
};

/** The value below `md`, then the value from `md` on. */
const fromMd = (below: string, from: string) => [
  below,
  below,
  from,
  from,
  from,
];

const TWELVE = "repeat(12, minmax(0, 1fr))";
const FOUR = "repeat(4, minmax(0, 1fr))";

describe("Grid below the first given breakpoint", () => {
  it("takes the full row without a size there", () => {
    expect(variables(<Grid size={{ md: 6 }} />, "column")).toEqual(
      fromMd("1 / -1", "auto / span 6"),
    );
  });

  it("takes the full row without the offset there", () => {
    const item = <Grid size={{ md: 6 }} offset={{ xs: 2 }} />;

    expect(variables(item, "column")).toEqual(fromMd("1 / -1", "3 / span 6"));
  });

  it("has 12 columns as a container", () => {
    const container = <Grid container columns={{ md: 4 }} />;

    expect(variables(container, "columns")).toEqual(fromMd(TWELVE, FOUR));
  });

  it("has no spacing as a container", () => {
    const none = variables(<Grid container spacing={0} />, "gap")[0] ?? "";
    const two = variables(<Grid container spacing={2} />, "gap")[0] ?? "";
    expect(none).not.toBe("");
    expect(two).not.toBe(none);

    const container = <Grid container spacing={{ md: 2 }} />;

    expect(variables(container, "gap")).toEqual(fromMd(none, two));
  });

  it.each([
    {
      prop: "size",
      ui: <Grid size={6} />,
      property: "column",
      expected: "auto / span 6",
    },
    {
      prop: "columns",
      ui: <Grid container columns={4} />,
      property: "columns",
      expected: FOUR,
    },
    {
      prop: "spacing",
      ui: <Grid container spacing={2} />,
      property: "gap",
      expected: "calc(var(--spacing) * 2)",
    },
  ])("uses a plain $prop at every breakpoint", ({ ui, property, expected }) => {
    expect(variables(ui, property)).toEqual(BREAKPOINTS.map(() => expected));
  });
});
