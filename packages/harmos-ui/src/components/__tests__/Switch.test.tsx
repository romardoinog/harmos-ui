import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Switch from "../Switch";

afterEach(cleanup);

/** The thumb is the only child of the switch. jsdom has no layout, so the tests read its classes. */
const renderThumb = (size: "small" | undefined) => {
  render(<Switch size={size} defaultChecked />);
  const thumb = screen.getByRole("switch").firstElementChild;
  if (thumb == null) throw new Error("The switch has no thumb.");
  return thumb;
};

describe("Switch thumb", () => {
  it.each([
    {
      name: "small",
      size: "small" as const,
      move: "rtl:data-checked:-translate-x-3",
    },
    {
      name: "default",
      size: undefined,
      move: "rtl:data-checked:-translate-x-4",
    },
  ])(
    "moves to the other side on a right-to-left page ($name)",
    ({ size, move }) => {
      expect(renderThumb(size).classList.contains(move)).toBe(true);
    },
  );

  it.each([
    {
      name: "small",
      size: "small" as const,
      move: "data-checked:translate-x-3",
    },
    { name: "default", size: undefined, move: "data-checked:translate-x-4" },
  ])("keeps its move on a left-to-right page ($name)", ({ size, move }) => {
    expect(renderThumb(size).classList.contains(move)).toBe(true);
  });
});
