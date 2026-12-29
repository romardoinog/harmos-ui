import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Slider from "./Slider";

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

  it("sizes the control for mouse and touch targets", () => {
    const { container } = render(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        classes={{ control: "app-control" }}
      />,
    );

    const control = container.querySelector(".app-control");
    expect(control).not.toBeNull();
    const classes = [...(control?.classList ?? [])];

    expect(classes).toContain("h-8");
    expect(classes).toContain("pointer-coarse:h-11");
    expect(classes).not.toContain("h-11");
  });

  it("positions marks below the track center and reserves space on the control", () => {
    const { container, rerender } = render(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        classes={{ control: "app-control", mark: "app-mark" }}
        marks={[
          { value: 0, label: "Min" },
          { value: 100, label: "Max" },
        ]}
      />,
    );

    const marks = container.querySelectorAll(".app-mark");
    expect(marks).toHaveLength(2);
    for (const mark of marks) {
      const markClasses = [...mark.classList];
      expect(markClasses).toContain("top-[calc(50%+0.625rem)]");
      expect(markClasses).not.toContain("top-8");
    }

    const controlWithMarks = container.querySelector(".app-control");
    expect(controlWithMarks).not.toBeNull();
    const withMarksClasses = [...(controlWithMarks?.classList ?? [])];
    expect(withMarksClasses).toContain("mb-2.5");
    expect(withMarksClasses).toContain("pointer-coarse:mb-1");
    expect(withMarksClasses).not.toContain("mb-1.5");
    expect(withMarksClasses).not.toContain("pointer-coarse:mb-0");

    rerender(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        classes={{ control: "app-control", mark: "app-mark" }}
      />,
    );

    const controlWithoutMarks = container.querySelector(".app-control");
    expect(controlWithoutMarks).not.toBeNull();
    const withoutMarksClasses = [...(controlWithoutMarks?.classList ?? [])];
    expect(withoutMarksClasses).not.toContain("mb-2.5");
    expect(withoutMarksClasses).not.toContain("pointer-coarse:mb-1");
    expect(withoutMarksClasses).not.toContain("mb-1.5");
    expect(withoutMarksClasses).not.toContain("pointer-coarse:mb-0");
  });

  it("renders only the control inside the root without label and showValue", () => {
    const { container } = render(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        classes={{ control: "app-control" }}
      />,
    );

    const root = container.firstElementChild;
    const control = container.querySelector(".app-control");

    expect(root).not.toBeNull();
    expect(control).not.toBeNull();
    expect(root?.children).toHaveLength(1);
    expect(root?.children[0]).toBe(control);
  });

  it("keeps the track height for small and medium sizes", () => {
    const { container, rerender } = render(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        size="small"
        classes={{ track: "app-track" }}
      />,
    );

    const smallTrack = container.querySelector(".app-track");
    expect(smallTrack).not.toBeNull();
    const smallClasses = [...(smallTrack?.classList ?? [])];
    expect(smallClasses).toContain("h-1");
    expect(smallClasses).not.toContain("h-1.5");

    rerender(
      <Slider
        aria-label="Volume"
        defaultValue={30}
        size="medium"
        classes={{ track: "app-track" }}
      />,
    );

    const mediumTrack = container.querySelector(".app-track");
    expect(mediumTrack).not.toBeNull();
    const mediumClasses = [...(mediumTrack?.classList ?? [])];
    expect(mediumClasses).toContain("h-1.5");
    expect(mediumClasses).not.toContain("h-1");
  });
});
