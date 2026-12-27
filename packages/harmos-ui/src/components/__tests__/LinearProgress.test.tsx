import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Attachment from "../Attachment";
import LinearProgress from "../LinearProgress";

afterEach(cleanup);

const classTokens = (element: Element): string[] =>
  (element.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean);

const getIndicator = (progressbar: HTMLElement): HTMLElement => {
  const indicator = progressbar.firstElementChild?.firstElementChild;
  if (!(indicator instanceof HTMLElement)) {
    throw new Error("Expected LinearProgress to render an indicator element");
  }
  return indicator;
};

describe("LinearProgress", () => {
  it.each([
    { label: "by default", value: undefined },
    { label: "with null value", value: null },
  ])(
    "renders an indeterminate progressbar with motion-safe animation and static fallback width $label",
    ({ value }) => {
      render(<LinearProgress aria-label="Loading" value={value} />);

      const bar = screen.getByRole("progressbar", { name: "Loading" });
      const indicator = getIndicator(bar);
      const indicatorClasses = classTokens(indicator);

      expect(bar.getAttribute("aria-valuemin")).toBe("0");
      expect(bar.getAttribute("aria-valuemax")).toBe("100");
      expect(bar.getAttribute("aria-valuenow")).toBeNull();
      expect(indicator.hasAttribute("data-indeterminate")).toBe(true);
      expect(indicatorClasses).toContain("data-indeterminate:w-2/5");
      expect(indicatorClasses).toContain(
        "motion-safe:data-indeterminate:animate-indeterminate",
      );
      expect(indicatorClasses).toContain("motion-reduce:transition-none");
      expect(indicatorClasses).not.toContain(
        "data-indeterminate:animate-indeterminate",
      );
    },
  );

  it.each([
    { value: 0, expectedNow: "0" },
    { value: 42, expectedNow: "42" },
    { value: 100, expectedNow: "100" },
  ])(
    "renders a determinate progressbar for value $value without data-indeterminate",
    ({ value, expectedNow }) => {
      render(<LinearProgress aria-label="Upload progress" value={value} />);

      const bar = screen.getByRole("progressbar", { name: "Upload progress" });
      const indicator = getIndicator(bar);

      expect(bar.getAttribute("aria-valuemin")).toBe("0");
      expect(bar.getAttribute("aria-valuemax")).toBe("100");
      expect(bar.getAttribute("aria-valuenow")).toBe(expectedNow);
      expect(indicator.hasAttribute("data-indeterminate")).toBe(false);
      expect(indicator.style.width).toBe(`${value}%`);
      expect(classTokens(indicator)).toContain("motion-reduce:transition-none");
    },
  );

  it("embeds an indeterminate LinearProgress with motion-safe animation in Attachment while processing", () => {
    render(<Attachment title="report.pdf" state="processing" />);

    const bar = screen.getByRole("progressbar");
    const indicator = getIndicator(bar);
    const indicatorClasses = classTokens(indicator);

    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect(indicator.hasAttribute("data-indeterminate")).toBe(true);
    expect(indicatorClasses).toContain("data-indeterminate:w-2/5");
    expect(indicatorClasses).toContain(
      "motion-safe:data-indeterminate:animate-indeterminate",
    );
    expect(indicatorClasses).not.toContain(
      "data-indeterminate:animate-indeterminate",
    );
  });

  it("embeds a determinate LinearProgress in Attachment while uploading with progress", () => {
    render(<Attachment title="report.pdf" state="uploading" progress={55} />);

    const bar = screen.getByRole("progressbar");
    const indicator = getIndicator(bar);

    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-valuenow")).toBe("55");
    expect(indicator.hasAttribute("data-indeterminate")).toBe(false);
  });
});
