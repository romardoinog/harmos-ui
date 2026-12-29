// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import ButtonSizes from "../examples/button/Sizes";
import ChipSizes from "../examples/chip/Sizes";
import IconButtonSizes from "../examples/icon-button/Sizes";

type ExpectedControl = {
  readonly name: string;
  readonly sizeClass: string;
};

afterEach(() => {
  cleanup();
});

const getClasses = (element: Element | null): ReadonlyArray<string> =>
  element === null ? [] : Array.from(element.classList);

const getChipRoot = (labelElement: HTMLElement): HTMLElement | null => {
  let current = labelElement.parentElement;
  while (current !== null) {
    if (Array.from(current.classList).some((name) => /^h-\d+$/.test(name))) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
};

const expectOrderedButtons = (
  expected: ReadonlyArray<ExpectedControl>,
): void => {
  const buttons = screen.getAllByRole("button");
  expect(buttons).toHaveLength(expected.length);

  for (const [index, { name, sizeClass }] of expected.entries()) {
    const button = screen.getByRole("button", { name });
    expect(buttons[index]).toBe(button);
    expect(getClasses(button)).toContain(sizeClass);
  }
};

describe("size examples", () => {
  it("renders four Button sizes in order", () => {
    render(<ButtonSizes />);

    expectOrderedButtons([
      { name: "Extra small", sizeClass: "min-h-6" },
      { name: "Small", sizeClass: "min-h-8" },
      { name: "Medium", sizeClass: "min-h-10" },
      { name: "Large", sizeClass: "min-h-12" },
    ]);
  });

  it("renders four IconButton sizes in order", () => {
    render(<IconButtonSizes />);

    expectOrderedButtons([
      { name: "Messages, extra small", sizeClass: "size-6" },
      { name: "Messages, small", sizeClass: "size-8" },
      { name: "Messages, medium", sizeClass: "size-10" },
      { name: "Messages, large", sizeClass: "size-12" },
    ]);
  });

  it("renders four Chip sizes in order", () => {
    const { container } = render(<ChipSizes />);
    const chips: ReadonlyArray<Element> = Array.from(container.children);
    const expected: ReadonlyArray<ExpectedControl> = [
      { name: "Extra small", sizeClass: "h-5" },
      { name: "Small", sizeClass: "h-6" },
      { name: "Medium", sizeClass: "h-8" },
      { name: "Large", sizeClass: "h-10" },
    ];

    expect(chips).toHaveLength(expected.length);

    for (const [index, { name, sizeClass }] of expected.entries()) {
      const root = getChipRoot(screen.getByText(name));
      expect(root).not.toBeNull();
      expect(root).toBe(chips[index]);
      expect(getClasses(root)).toContain(sizeClass);
    }
  });
});
