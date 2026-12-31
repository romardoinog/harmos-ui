import { type ReactElement, type ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import createTheme from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";
import Button, { type ButtonProps } from "./Button";
import ButtonGroup, { type ButtonGroupProps } from "./ButtonGroup";

afterEach(cleanup);

const HORIZONTAL = [
  "[&>*:not(:first-child)]:-ms-(--default-border-width)",
  "[&>*:not(:first-child)]:rounded-s-none",
  "[&>*:not(:last-child)]:rounded-e-none",
];

const VERTICAL = [
  "flex-col",
  "[&>*:not(:first-child)]:-mt-(--default-border-width)",
  "[&>*:not(:first-child)]:rounded-t-none",
  "[&>*:not(:last-child)]:rounded-b-none",
];

// The divider colours only the side of a button that touches the button before it.
const START_DIVIDER =
  "[&>*:not(:first-child)]:border-s-(color:--color-control-edge,color-mix(in_oklab,var(--on-tone)_30%,transparent))";

const TOP_DIVIDER =
  "[&>*:not(:first-child)]:border-t-(color:--color-control-edge,color-mix(in_oklab,var(--on-tone)_30%,transparent))";

const groupClasses = (ui: ReactElement) => {
  render(ui);
  return [...screen.getByRole("group").classList];
};

describe("ButtonGroup orientation classes", () => {
  it.each([
    { orientation: "horizontal", present: HORIZONTAL, absent: VERTICAL },
    { orientation: "vertical", present: VERTICAL, absent: HORIZONTAL },
  ] as const)(
    "has each $orientation class as its own entry",
    ({ orientation, present, absent }) => {
      const classes = groupClasses(<ButtonGroup orientation={orientation} />);

      expect(classes).toEqual(expect.arrayContaining([...present]));
      for (const name of absent) expect(classes).not.toContain(name);
    },
  );
});

describe("ButtonGroup contained divider", () => {
  it.each([
    {
      variant: "contained",
      orientation: "horizontal",
      dividers: [START_DIVIDER],
    },
    { variant: "contained", orientation: "vertical", dividers: [TOP_DIVIDER] },
    { variant: "outlined", orientation: "horizontal", dividers: [] },
    { variant: "outlined", orientation: "vertical", dividers: [] },
    { variant: "text", orientation: "horizontal", dividers: [] },
    { variant: "text", orientation: "vertical", dividers: [] },
  ] as const)(
    "colours only the touching side of a $variant $orientation group",
    ({ variant, orientation, dividers }) => {
      const classes = groupClasses(
        <ButtonGroup variant={variant} orientation={orientation} />,
      );

      // Every divider class mixes its colour from `--on-tone`, also one that colours all four sides.
      expect(classes.filter((name) => name.includes("var(--on-tone)"))).toEqual(
        dividers,
      );
    },
  );
});

type Shared = Required<Pick<ButtonProps, "variant" | "color" | "size">>;

const GROUP: Shared = { variant: "contained", color: "error", size: "large" };

const classesOf = (name: string) => [
  ...screen.getByRole("button", { name }).classList,
];

/** Renders a button in a group, and a button alone with the props it must end up with. */
const renderPair = (
  group: Shared,
  own: Partial<Shared>,
  expected: Shared,
  wrap: (ui: ReactNode) => ReactNode = (ui) => ui,
) =>
  render(
    wrap(
      <>
        <ButtonGroup {...group}>
          <Button {...own}>Grouped</Button>
        </ButtonGroup>
        <Button {...expected}>Alone</Button>
      </>,
    ),
  );

describe("ButtonGroup props", () => {
  it.each<Shared>([
    GROUP,
    { variant: "text", color: "secondary", size: "small" },
    { variant: "outlined", color: "info", size: "medium" },
  ])("gives $variant, $color and $size to a Button", (group) => {
    renderPair(group, {}, group);

    expect(classesOf("Grouped")).toEqual(classesOf("Alone"));
  });

  it.each<{ prop: keyof Shared; own: Partial<Shared> }>([
    { prop: "variant", own: { variant: "text" } },
    { prop: "color", own: { color: "info" } },
    { prop: "size", own: { size: "small" } },
  ])("lets the own $prop of a Button win", ({ own }) => {
    renderPair(GROUP, own, { ...GROUP, ...own });

    expect(classesOf("Grouped")).toEqual(classesOf("Alone"));
  });

  it("gives its values to a Button over the defaultProps of the theme", () => {
    const theme = createTheme({
      components: {
        Button: {
          defaultProps: { variant: "text", color: "info", size: "small" },
        },
      },
    });

    renderPair(GROUP, {}, GROUP, (ui) => (
      <ThemeProvider theme={theme}>{ui}</ThemeProvider>
    ));

    expect(classesOf("Grouped")).toEqual(classesOf("Alone"));
  });

  it("gives size xs to buttons in the group and lets an own size lg win", () => {
    render(
      <ButtonGroup size="xs">
        <Button>First</Button>
        <Button>Second</Button>
        <Button size="lg">Large</Button>
      </ButtonGroup>,
    );

    expect(classesOf("First")).toContain("min-h-6");
    expect(classesOf("Second")).toContain("min-h-6");
    expect(classesOf("Large")).toContain("min-h-12");
    expect(classesOf("Large")).not.toContain("min-h-6");
  });

  it("gives ps-(--icon-pad) and sm icon padding variable to a Button with startIcon", () => {
    render(
      <ButtonGroup size="sm">
        <Button startIcon={<span aria-hidden="true" />}>Grouped</Button>
      </ButtonGroup>,
    );

    const classes = classesOf("Grouped");
    expect(classes).toContain("ps-(--icon-pad)");
    expect(classes).toContain("[--icon-pad:--spacing(1.5)]");
  });
});

describe("ButtonGroup icon padding", () => {
  it.each<Pick<ButtonGroupProps, "fullWidth" | "orientation">>([
    { fullWidth: true, orientation: "horizontal" },
    { fullWidth: true, orientation: "vertical" },
    { fullWidth: false, orientation: "vertical" },
  ])(
    "keeps both paddings of a Button with fullWidth $fullWidth and orientation $orientation",
    (group) => {
      render(
        <ButtonGroup {...group}>
          <Button startIcon={<span aria-hidden="true" />}>Start</Button>
          <Button endIcon={<span aria-hidden="true" />}>End</Button>
        </ButtonGroup>,
      );

      expect(classesOf("Start")).toContain("px-4");
      expect(classesOf("Start")).not.toContain("ps-(--icon-pad)");
      expect(classesOf("End")).toContain("px-4");
      expect(classesOf("End")).not.toContain("pe-(--icon-pad)");
    },
  );

  it("updates the padding of a Button if the group gets the full width", () => {
    const renderGroup = (fullWidth: boolean) => (
      <ButtonGroup fullWidth={fullWidth}>
        <Button startIcon={<span aria-hidden="true" />}>Save</Button>
      </ButtonGroup>
    );
    const { rerender } = render(renderGroup(false));
    expect(classesOf("Save")).toContain("ps-(--icon-pad)");

    rerender(renderGroup(true));
    expect(classesOf("Save")).not.toContain("ps-(--icon-pad)");
  });
});
