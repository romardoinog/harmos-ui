import { type ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTheme from "../../theme/createTheme";
import ThemeProvider from "../../theme/ThemeProvider";
import ToggleButton, { ToggleButtonGroup } from "../ToggleButton";

afterEach(cleanup);

const classesOf = (name: string) => [
  ...screen.getByRole("button", { name }).classList,
];

const icon = <svg aria-hidden="true" />;

// The side padding of a square is smaller by the border, so it stays a square with every border width.
const SMALL_PADDING = "px-[calc(0.5rem-var(--default-border-width))]";
const MEDIUM_PADDING = "px-[calc(0.6875rem-var(--default-border-width))]";
const LARGE_PADDING = "px-[calc(0.875rem-var(--default-border-width))]";

const SIZES = [
  { size: "small", square: "min-w-8", padding: SMALL_PADDING },
  { size: "medium", square: "min-w-10", padding: MEDIUM_PADDING },
  { size: "large", square: "min-w-12", padding: LARGE_PADDING },
] as const;

// No padding, and the side padding of a toggle with text. A square has neither.
const OTHER_PADDING = ["px-0", "px-3", "px-4", "px-5"];

describe("ToggleButton with only an icon", () => {
  const expectSquare = (name: string, width: string, padding: string) => {
    const classes = classesOf(name);

    expect(classes).toContain(padding);
    expect(classes).toContain(width);
    for (const other of OTHER_PADDING) {
      expect(classes).not.toContain(other);
    }
  };

  it.each(SIZES)("is a square at size $size", ({ size, square, padding }) => {
    render(
      <ToggleButton size={size} aria-label="Bold">
        {icon}
      </ToggleButton>,
    );

    expectSquare("Bold", square, padding);
  });

  it("is a medium square without a size", () => {
    render(<ToggleButton aria-label="Bold">{icon}</ToggleButton>);

    expectSquare("Bold", "min-w-10", MEDIUM_PADDING);
  });

  it("is a square with a name from aria-labelledby", () => {
    render(
      <>
        <span id="bold-label">Bold</span>
        <ToggleButton aria-labelledby="bold-label">{icon}</ToggleButton>
      </>,
    );

    expectSquare("Bold", "min-w-10", MEDIUM_PADDING);
  });

  it("keeps room at the sides of one text element that has an aria-label", () => {
    render(
      <ToggleButton aria-label="Bold">
        <span>B</span>
      </ToggleButton>,
    );
    const classes = classesOf("Bold");

    expect(classes).toContain(MEDIUM_PADDING);
    expect(classes).not.toContain("px-0");
  });

  it.each(SIZES)("keeps the touch width at size $size", ({ size }) => {
    render(
      <ToggleButton size={size} aria-label="Bold">
        {icon}
      </ToggleButton>,
    );
    const classes = classesOf("Bold");

    expect(classes).toContain("pointer-coarse:min-w-11");
    expect(
      classes.filter((name) => name.startsWith("data-icon-only:")),
    ).toEqual([]);
  });
});

describe("ToggleButton with text", () => {
  const contents: ReadonlyArray<{ title: string; children: ReactNode }> = [
    { title: "one element with text", children: <span>Monthly</span> },
    { title: "plain text", children: "Monthly" },
    { title: "an icon beside text", children: [icon, "Monthly"] },
    {
      title: "a fragment",
      children: (
        <>
          {icon}
          Monthly
        </>
      ),
    },
  ];

  it.each(contents)("keeps its side padding around $title", ({ children }) => {
    render(<ToggleButton>{children}</ToggleButton>);
    const classes = classesOf("Monthly");

    expect(classes).toContain("px-4");
    expect(classes).not.toContain("px-0");
  });
});

describe("ToggleButton overrides", () => {
  const overrides = "min-w-20 px-6";

  const layers = [
    {
      title: "className",
      ui: (
        <ToggleButton aria-label="Bold" className={overrides}>
          {icon}
        </ToggleButton>
      ),
      theme: createTheme(),
    },
    {
      title: "the classes prop",
      ui: (
        <ToggleButton aria-label="Bold" classes={{ root: overrides }}>
          {icon}
        </ToggleButton>
      ),
      theme: createTheme(),
    },
    {
      title: "the theme classes",
      ui: <ToggleButton aria-label="Bold">{icon}</ToggleButton>,
      theme: createTheme({
        components: { ToggleButton: { classes: { root: overrides } } },
      }),
    },
  ];

  it.each(layers)(
    "lets $title replace the square of an icon",
    ({ ui, theme }) => {
      render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
      const classes = classesOf("Bold");

      expect(classes).toContain("min-w-20");
      expect(classes).toContain("px-6");
      expect(
        classes.filter(
          (name) =>
            !name.startsWith("pointer-coarse:") &&
            [MEDIUM_PADDING, "min-w-10"].some(
              (square) => name === square || name.endsWith(`:${square}`),
            ),
        ),
      ).toEqual([]);
    },
  );
});

describe("ToggleButtonGroup overrides", () => {
  it("lets className remove every radius of a group of small toggles", () => {
    render(
      <ToggleButtonGroup
        aria-label="Period"
        className="rounded-none"
        value={[]}
        onChange={vi.fn()}
      >
        <ToggleButton size="small" value="month">
          Monthly
        </ToggleButton>
        <ToggleButton size="small" value="year">
          Yearly
        </ToggleButton>
      </ToggleButtonGroup>,
    );
    const classes = [
      ...screen.getByRole("group", { name: "Period" }).classList,
    ];

    expect(classes).toContain("rounded-none");
    expect(
      classes.filter(
        (name) => name.includes("rounded-") && name !== "rounded-none",
      ),
    ).toEqual([]);
  });
});
