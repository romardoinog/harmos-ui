import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Slider from "../Slider";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** jsdom has no layout, and the thumb stays hidden until it can be measured. */
const giveLayout = () =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 100,
    bottom: 100,
    width: 100,
    height: 100,
    toJSON: () => ({}),
  });

describe("Slider", () => {
  it("names the input with aria-label", async () => {
    giveLayout();
    render(<Slider aria-label="Volume" defaultValue={30} />);

    const input = await screen.findByRole("slider", { name: "Volume" });

    expect(input.tagName).toBe("INPUT");
  });

  it("names each thumb of a range with getAriaLabel over aria-label", async () => {
    giveLayout();
    render(
      <Slider
        aria-label="Volume"
        getAriaLabel={(index) => (index === 0 ? "From" : "To")}
        defaultValue={[10, 20]}
      />,
    );

    expect(await screen.findByRole("slider", { name: "From" })).toBeDefined();
    expect(screen.getByRole("slider", { name: "To" })).toBeDefined();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
  });

  it("shows the value without an empty label element", () => {
    const { container } = render(
      <Slider showValue defaultValue={30} classes={{ label: "app-label" }} />,
    );

    expect(screen.getByText("30")).toBeDefined();
    expect(container.querySelector(".app-label")).toBeNull();
  });
});
