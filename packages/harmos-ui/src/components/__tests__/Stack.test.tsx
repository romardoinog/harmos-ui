import { type ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import createTheme from "../../theme/createTheme";
import ThemeProvider from "../../theme/ThemeProvider";
import Stack, { type StackProps } from "../Stack";

afterEach(cleanup);

const rootClasses = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!root) throw new Error("no root element");
  return [...root.classList];
};

const BREAKPOINT_PREFIX = /^(sm|md|lg|xl):/;

describe("Stack classes", () => {
  it("has the responsive classes with spacing", () => {
    const classes = rootClasses(<Stack spacing={2} />);

    expect(classes).toContain("responsive-gap");
    expect(classes).toContain("responsive-direction");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });

  it.each([
    {
      className: "gap-4 flex-row",
      removed: ["responsive-gap", "responsive-direction"],
      kept: [],
    },
    {
      className: "gap-4",
      removed: ["responsive-gap"],
      kept: ["responsive-direction"],
    },
    {
      className: "flex-row",
      removed: ["responsive-direction"],
      kept: ["responsive-gap"],
    },
  ])("lets className $className win", ({ className, removed, kept }) => {
    const classes = rootClasses(<Stack className={className} />);

    expect(classes).toEqual(
      expect.arrayContaining([...className.split(" "), ...kept]),
    );
    for (const name of removed) expect(classes).not.toContain(name);
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });
});

const directions = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!(root instanceof HTMLElement)) throw new Error("no root element");
  return ["xs", "sm", "md", "lg", "xl"].map((breakpoint) =>
    root.style.getPropertyValue(`--direction-${breakpoint}`),
  );
};

describe("Stack direction", () => {
  it.each([
    {
      title: "a column below the first given breakpoint",
      direction: { md: "row" as const },
      expected: ["column", "column", "row", "row", "row"],
    },
    {
      title: "a plain direction at every width",
      direction: "row" as const,
      expected: ["row", "row", "row", "row", "row"],
    },
  ])("has $title", ({ direction, expected }) => {
    expect(directions(<Stack direction={direction} />)).toEqual(expected);
  });
});

const gaps = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!(root instanceof HTMLElement)) throw new Error("no root element");
  return ["xs", "sm", "md", "lg", "xl"].map((breakpoint) =>
    root.style.getPropertyValue(`--gap-${breakpoint}`),
  );
};

describe("Stack spacing", () => {
  it("has no spacing below the first given breakpoint", () => {
    const none = gaps(<Stack spacing={0} />)[0] ?? "";
    const two = gaps(<Stack spacing={2} />)[0] ?? "";
    expect(none).not.toBe("");
    expect(two).not.toBe(none);

    expect(gaps(<Stack spacing={{ md: 2 }} />)).toEqual([
      none,
      none,
      two,
      two,
      two,
    ]);
  });

  it("uses a plain spacing at every breakpoint", () => {
    expect(gaps(<Stack spacing={2} />)).toEqual(
      Array(5).fill("calc(var(--spacing) * 2)"),
    );
  });
});

const ALIGNMENT_CLASS = /^(items|justify)-|^flex-(wrap|nowrap)$/;
const ALIGNMENT_ATTRIBUTES = ["alignitems", "justifycontent", "flexwrap"];

describe("Stack alignment", () => {
  it.each<{ props: StackProps; expected: string }>([
    { props: { alignItems: "start" }, expected: "items-start" },
    { props: { alignItems: "center" }, expected: "items-center" },
    { props: { alignItems: "end" }, expected: "items-end" },
    { props: { alignItems: "stretch" }, expected: "items-stretch" },
    { props: { alignItems: "baseline" }, expected: "items-baseline" },
    { props: { justifyContent: "start" }, expected: "justify-start" },
    { props: { justifyContent: "center" }, expected: "justify-center" },
    { props: { justifyContent: "end" }, expected: "justify-end" },
    { props: { justifyContent: "space-between" }, expected: "justify-between" },
    { props: { flexWrap: "wrap" }, expected: "flex-wrap" },
    { props: { flexWrap: "nowrap" }, expected: "flex-nowrap" },
  ])("has only the alignment class $expected", ({ props, expected }) => {
    const classes = rootClasses(<Stack {...props} />);

    expect(classes.filter((name) => ALIGNMENT_CLASS.test(name))).toEqual([
      expected,
    ]);
  });

  it("has no alignment class without the props", () => {
    const classes = rootClasses(<Stack />);

    expect(classes.filter((name) => ALIGNMENT_CLASS.test(name))).toEqual([]);
  });

  it.each([
    {
      className: "items-end",
      removed: "items-center",
      kept: ["justify-center", "flex-wrap"],
    },
    {
      className: "justify-end",
      removed: "justify-center",
      kept: ["items-center", "flex-wrap"],
    },
    {
      className: "flex-nowrap",
      removed: "flex-wrap",
      kept: ["items-center", "justify-center"],
    },
  ])(
    "lets className $className replace $removed of the prop",
    ({ className, removed, kept }) => {
      const classes = rootClasses(
        <Stack
          alignItems="center"
          justifyContent="center"
          flexWrap="wrap"
          className={className}
        />,
      );

      expect(classes).toEqual(expect.arrayContaining([className, ...kept]));
      expect(classes).not.toContain(removed);
    },
  );

  it("keeps the alignment props off the DOM", () => {
    const root = render(
      <Stack alignItems="center" justifyContent="center" flexWrap="wrap" />,
    ).container.firstElementChild;
    if (!root) throw new Error("no root element");

    for (const name of ALIGNMENT_ATTRIBUTES) {
      expect(root.getAttributeNames()).not.toContain(name);
    }
  });
});

describe("Stack theme", () => {
  const theme = createTheme({
    components: {
      Stack: {
        defaultProps: {
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        },
      },
    },
  });

  const themedRoot = (ui: ReactElement) => {
    const root = render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>)
      .container.firstElementChild;
    if (!root) throw new Error("no root element");
    return root;
  };

  it("takes the alignment props from defaultProps", () => {
    const root = themedRoot(<Stack />);

    expect([...root.classList]).toEqual(
      expect.arrayContaining(["items-center", "justify-between", "flex-wrap"]),
    );
    for (const name of ALIGNMENT_ATTRIBUTES) {
      expect(root.getAttributeNames()).not.toContain(name);
    }
  });

  it("lets the props of the app win over defaultProps", () => {
    const root = themedRoot(
      <Stack alignItems="end" justifyContent="start" flexWrap="nowrap" />,
    );

    expect(
      [...root.classList].filter((name) => ALIGNMENT_CLASS.test(name)).sort(),
    ).toEqual(["flex-nowrap", "items-end", "justify-start"]);
  });
});
