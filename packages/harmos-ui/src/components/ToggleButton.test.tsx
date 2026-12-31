import { type ReactNode, useState } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import createTheme from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";
import ToggleButton, { ToggleButtonGroup } from "./ToggleButton";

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

describe("ToggleButton size classes", () => {
  const controlIcon = "[&>svg:not([class*='size-'])]:size-(--control-icon)";
  const sizeTokens = [
    {
      size: "small",
      expected: [
        "min-h-8",
        "gap-1.5",
        "rounded-xl",
        "px-3",
        "text-[0.8125rem]/5",
        "[--control-icon:1rem]",
        "pointer-coarse:min-h-11",
        controlIcon,
      ],
    },
    {
      size: "medium",
      expected: [
        "min-h-10",
        "gap-2",
        "rounded-2xl",
        "px-4",
        "text-sm",
        "[--control-icon:1.125rem]",
        "pointer-coarse:min-h-11",
        controlIcon,
      ],
    },
    {
      size: "large",
      expected: [
        "min-h-12",
        "gap-2",
        "rounded-2xl",
        "px-5",
        "text-base",
        "[--control-icon:1.25rem]",
        "pointer-coarse:min-h-12",
        controlIcon,
      ],
    },
  ] as const;

  it.each(sizeTokens)(
    "keeps origin/main CONTROL_SIZES classes for size $size",
    ({ size, expected }) => {
      render(<ToggleButton size={size}>Monthly</ToggleButton>);
      const classes = classesOf("Monthly");

      for (const token of expected) {
        expect(classes).toContain(token);
      }
    },
  );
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

const button = (name: string) => screen.getByRole("button", { name });

const isPressed = (name: string) => button(name).getAttribute("aria-pressed");

describe("ToggleButton outside a group", () => {
  it("changes its state on each press and calls onPressedChange with the event and the state", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(<ToggleButton onPressedChange={onPressedChange}>Bold</ToggleButton>);
    expect(isPressed("Bold")).toBe("false");

    await user.click(button("Bold"));
    expect(isPressed("Bold")).toBe("true");

    await user.click(button("Bold"));
    expect(isPressed("Bold")).toBe("false");
    expect(onPressedChange.mock.calls).toEqual([
      [expect.any(Event), true],
      [expect.any(Event), false],
    ]);
  });

  it("keeps the state of pressed until the app changes it", async () => {
    const onPressedChange = vi.fn();
    const view = (pressed: boolean) => (
      <ToggleButton pressed={pressed} onPressedChange={onPressedChange}>
        Bold
      </ToggleButton>
    );
    const { rerender } = render(view(true));

    await userEvent.setup().click(button("Bold"));

    expect(onPressedChange.mock.calls).toEqual([[expect.any(Event), false]]);
    expect(isPressed("Bold")).toBe("true");

    rerender(view(false));

    expect(isPressed("Bold")).toBe("false");
  });

  it("does nothing on a press while it is disabled", async () => {
    const onPressedChange = vi.fn();
    render(
      <ToggleButton disabled onPressedChange={onPressedChange}>
        Bold
      </ToggleButton>,
    );

    await userEvent.setup().click(button("Bold"));

    expect(isPressed("Bold")).toBe("false");
    expect(onPressedChange).not.toHaveBeenCalled();
  });
});

const PERIODS = (
  <>
    <ToggleButton value="month">Monthly</ToggleButton>
    <ToggleButton value="year">Yearly</ToggleButton>
  </>
);

/** An app that keeps the one name of an exclusive group. */
function OnePeriod({
  onChange,
}: {
  onChange: (event: Event, value: string | null) => void;
}) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <ToggleButtonGroup
      exclusive
      aria-label="Period"
      value={value}
      onChange={(event, next) => {
        onChange(event, next);
        setValue(next);
      }}
    >
      {PERIODS}
    </ToggleButtonGroup>
  );
}

/** An app that keeps the list of names of a group. */
function SeveralPeriods({
  onChange,
}: {
  onChange: (event: Event, value: ReadonlyArray<string>) => void;
}) {
  const [value, setValue] = useState<ReadonlyArray<string>>([]);
  return (
    <ToggleButtonGroup
      aria-label="Period"
      value={value}
      onChange={(event, next) => {
        onChange(event, next);
        setValue(next);
      }}
    >
      {PERIODS}
    </ToggleButtonGroup>
  );
}

describe("ToggleButtonGroup", () => {
  it("gives one name with exclusive, and null when nothing is pressed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<OnePeriod onChange={onChange} />);

    await user.click(button("Monthly"));
    expect(isPressed("Monthly")).toBe("true");

    await user.click(button("Yearly"));
    expect(isPressed("Monthly")).toBe("false");
    expect(isPressed("Yearly")).toBe("true");

    await user.click(button("Yearly"));
    expect(isPressed("Yearly")).toBe("false");
    expect(onChange.mock.calls).toEqual([
      [expect.any(Event), "month"],
      [expect.any(Event), "year"],
      [expect.any(Event), null],
    ]);
  });

  it("gives a list of names without exclusive", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SeveralPeriods onChange={onChange} />);

    await user.click(button("Monthly"));
    await user.click(button("Yearly"));
    expect(isPressed("Monthly")).toBe("true");
    expect(isPressed("Yearly")).toBe("true");

    await user.click(button("Monthly"));
    expect(isPressed("Monthly")).toBe("false");
    expect(isPressed("Yearly")).toBe("true");
    expect(onChange.mock.calls).toEqual([
      [expect.any(Event), ["month"]],
      [expect.any(Event), ["month", "year"]],
      [expect.any(Event), ["year"]],
    ]);
  });

  it("keeps the pressed button of value until the app changes it", async () => {
    render(
      <ToggleButtonGroup exclusive value="month" onChange={vi.fn()}>
        {PERIODS}
      </ToggleButtonGroup>,
    );

    await userEvent.setup().click(button("Yearly"));

    expect(isPressed("Monthly")).toBe("true");
    expect(isPressed("Yearly")).toBe("false");
  });

  it.each([
    { orientation: "horizontal", key: "{ArrowRight}", other: "{ArrowDown}" },
    { orientation: "vertical", key: "{ArrowDown}", other: "{ArrowRight}" },
  ] as const)(
    "moves the focus with $key and not with $other in a $orientation group",
    async ({ orientation, key, other }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <ToggleButtonGroup
          orientation={orientation}
          value={[]}
          onChange={onChange}
        >
          {PERIODS}
        </ToggleButtonGroup>,
      );
      await user.tab();
      expect(document.activeElement).toBe(button("Monthly"));

      await user.keyboard(other);
      expect(document.activeElement).toBe(button("Monthly"));

      await user.keyboard(key);
      await waitFor(() =>
        expect(document.activeElement).toBe(button("Yearly")),
      );
      expect(onChange).not.toHaveBeenCalled();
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
