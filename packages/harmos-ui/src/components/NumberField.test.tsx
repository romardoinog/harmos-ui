import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import NumberField from "./NumberField";

afterEach(cleanup);

describe("NumberField", () => {
  it("names the textbox with aria-label", () => {
    render(<NumberField aria-label="Amount" />);

    expect(screen.getByRole("textbox", { name: "Amount" })).toBeDefined();
  });

  it.each([
    { size: "small", pad: "px-2.5", oldPad: "px-3", height: "min-h-8" },
    { size: "medium", pad: "px-3.5", oldPad: "px-4", height: "min-h-10" },
    { size: "large", pad: "px-4.5", oldPad: "px-5", height: "min-h-12" },
  ] as const)(
    "uses $pad and keeps $height on the $size box",
    ({ size, pad, oldPad, height }) => {
      render(<NumberField aria-label="Amount" size={size} />);
      const box = screen.getByRole("textbox").parentElement;
      if (box == null) throw new Error("The input has no box");
      const tokens = [...box.classList];

      expect(tokens).toContain(pad);
      expect(tokens).not.toContain(oldPad);
      expect(tokens).toContain(height);
    },
  );
});
