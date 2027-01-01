import { type ComponentType } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import IconButton, { type IconButtonBaseProps } from "./IconButton";
import Tooltip from "./Tooltip";

afterEach(cleanup);

const NO_NAME_WARNING =
  "HARMOS UI: an IconButton has no accessible name. Give it an aria-label or an aria-labelledby.";

/** Loads `IconButton` again, so that its module has no warning on record. */
const loadFreshIconButton = async () => {
  vi.resetModules();
  const { default: FreshIconButton } = await import("./IconButton");
  // A caller in JavaScript can leave the name out, which the type of `IconButton` refuses.
  return FreshIconButton as ComponentType<IconButtonBaseProps>;
};

const classesOf = () => [
  ...screen.getByRole("button", { name: "Menu" }).classList,
];

describe("IconButton sizes", () => {
  it.each([
    ["xs", "size-6"],
    ["sm", "size-8"],
    ["md", "size-10"],
    ["lg", "size-12"],
  ] as const)("sets %s to %s", (size, sizeClass) => {
    render(
      <IconButton aria-label="Menu" size={size}>
        <span />
      </IconButton>,
    );

    expect(classesOf()).toContain(sizeClass);
  });

  it("uses -ms-1.25 and not -ms-2 for xs with edge start", () => {
    render(
      <IconButton aria-label="Menu" size="xs" edge="start">
        <span />
      </IconButton>,
    );

    const classes = classesOf();
    expect(classes).toContain("-ms-1.25");
    expect(classes).not.toContain("-ms-2");
  });

  it("uses -ms-2 for sm with edge start", () => {
    render(
      <IconButton aria-label="Menu" size="sm" edge="start">
        <span />
      </IconButton>,
    );

    const classes = classesOf();
    expect(classes).toContain("-ms-2");
    expect(classes).not.toContain("-ms-1.25");
  });

  it.each([
    ["small", "size-8"],
    ["medium", "size-10"],
    ["large", "size-12"],
  ] as const)("sets long size %s to %s", (size, sizeClass) => {
    render(
      <IconButton aria-label="Menu" size={size}>
        <span />
      </IconButton>,
    );

    expect(classesOf()).toContain(sizeClass);
  });

  it("defaults to size-10 when size is omitted", () => {
    render(
      <IconButton aria-label="Menu">
        <span />
      </IconButton>,
    );

    const classes = classesOf();
    expect(classes).toContain("size-10");
    expect(classes).not.toContain("size-6");
    expect(classes).not.toContain("size-8");
    expect(classes).not.toContain("size-12");
  });

  it("uses -me-1.25 and not -me-2 for xs with edge end", () => {
    render(
      <IconButton aria-label="Menu" size="xs" edge="end">
        <span />
      </IconButton>,
    );

    const classes = classesOf();
    expect(classes).toContain("-me-1.25");
    expect(classes).not.toContain("-me-2");
  });
});

describe("IconButton name warning", () => {
  const spyOnError = () =>
    vi.spyOn(console, "error").mockImplementation(() => {});
  let error: ReturnType<typeof spyOnError>;

  beforeEach(() => {
    error = spyOnError();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it.each<{ kind: string; nameProps: Record<string, unknown> }>([
    { kind: "no name prop", nameProps: {} },
    { kind: "an empty aria-label", nameProps: { "aria-label": "" } },
    { kind: "a blank aria-label", nameProps: { "aria-label": "   " } },
    {
      kind: "an empty aria-labelledby and no aria-label",
      nameProps: { "aria-labelledby": "" },
    },
    {
      kind: "an aria-label of null and no aria-labelledby",
      nameProps: { "aria-label": null },
    },
    {
      kind: "a blank aria-labelledby and no aria-label",
      nameProps: { "aria-labelledby": "   " },
    },
  ])("warns once and still renders with $kind", async ({ nameProps }) => {
    const LooseIconButton = await loadFreshIconButton();

    render(
      <LooseIconButton {...nameProps}>
        <svg />
      </LooseIconButton>,
    );

    expect(screen.getByRole("button")).toBeDefined();
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith(NO_NAME_WARNING);
  });

  it.each([
    { kind: "an aria-label", nameProps: { "aria-label": "Close" } },
    {
      kind: "an aria-labelledby and no aria-label",
      nameProps: { "aria-labelledby": "title-id" },
    },
    {
      kind: "an empty aria-label and an aria-labelledby",
      nameProps: { "aria-label": "", "aria-labelledby": "title-id" },
    },
  ])("does not warn with $kind", async ({ nameProps }) => {
    const LooseIconButton = await loadFreshIconButton();

    render(
      <LooseIconButton {...nameProps}>
        <svg />
      </LooseIconButton>,
    );

    expect(screen.getByRole("button")).toBeDefined();
    expect(error).not.toHaveBeenCalled();
  });

  it("does not warn when a Tooltip with a text title names the button", async () => {
    const LooseIconButton = await loadFreshIconButton();

    render(
      <Tooltip title="Delete">
        <LooseIconButton>
          <svg />
        </LooseIconButton>
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toBeDefined();
    expect(error).not.toHaveBeenCalled();
  });

  it("warns once in total for two nameless buttons and a rerender", async () => {
    const LooseIconButton = await loadFreshIconButton();
    const buttons = () => (
      <>
        <LooseIconButton>
          <svg />
        </LooseIconButton>
        <LooseIconButton>
          <svg />
        </LooseIconButton>
      </>
    );
    const { rerender } = render(buttons());
    expect(screen.getAllByRole("button")).toHaveLength(2);

    rerender(buttons());

    expect(error).toHaveBeenCalledTimes(1);
  });

  it("does not warn in a production build", async () => {
    const LooseIconButton = await loadFreshIconButton();
    // Set after the import, so a value that the module reads while it loads does not count.
    vi.stubEnv("NODE_ENV", "production");

    render(
      <LooseIconButton>
        <svg />
      </LooseIconButton>,
    );

    expect(screen.getByRole("button")).toBeDefined();
    expect(error).not.toHaveBeenCalled();
  });
});
