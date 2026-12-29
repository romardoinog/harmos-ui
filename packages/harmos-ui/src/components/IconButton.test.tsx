import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import IconButton from "./IconButton";

afterEach(cleanup);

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
