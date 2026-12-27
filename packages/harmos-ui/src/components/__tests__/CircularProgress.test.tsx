import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Button from "../Button";
import CircularProgress from "../CircularProgress";
import Marker from "../Marker";
import Trace, { TraceItem } from "../Trace";

afterEach(cleanup);

const classTokens = (element: Element): string[] =>
  (element.getAttribute("class") ?? "").trim().split(/\s+/).filter(Boolean);

const getSvg = (progressbar: HTMLElement): SVGSVGElement => {
  const svg = progressbar.querySelector("svg");
  if (svg == null) {
    throw new Error("Expected CircularProgress to render an <svg>");
  }
  return svg;
};

const getCircles = (
  svg: SVGSVGElement,
): [SVGCircleElement, SVGCircleElement] => {
  const circles = Array.from(svg.querySelectorAll("circle"));
  const [track, arc] = circles;
  if (circles.length !== 2 || track == null || arc == null) {
    throw new Error(
      `Expected CircularProgress to render 2 <circle> elements, found ${circles.length}`,
    );
  }
  return [track, arc];
};

describe("CircularProgress", () => {
  it("renders an indeterminate progressbar with a reduced-motion spin override and visible arc by default", () => {
    render(<CircularProgress aria-label="Loading" />);

    const bar = screen.getByRole("progressbar", { name: "Loading" });
    const svg = getSvg(bar);
    const svgClasses = classTokens(svg);
    const [track, arc] = getCircles(svg);
    const dashArray = Number(arc.getAttribute("stroke-dasharray"));
    const dashOffset = Number(arc.getAttribute("stroke-dashoffset"));

    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svgClasses).toContain("animate-spin");
    expect(svgClasses).toContain("motion-reduce:animate-none");
    expect(track.getAttribute("stroke-dashoffset")).toBeNull();
    expect(dashArray).toBeGreaterThan(0);
    expect(dashOffset).toBeGreaterThan(0);
    expect(dashOffset).toBeLessThan(dashArray);
    expect(classTokens(arc)).toContain("motion-reduce:transition-none");
  });

  it.each([
    { value: 0, expectedNow: "0" },
    { value: 64.6, expectedNow: "65" },
    { value: 100, expectedNow: "100" },
  ])(
    "renders a determinate progressbar for value $value without spin animation",
    ({ value, expectedNow }) => {
      render(
        <CircularProgress
          aria-label="Upload progress"
          variant="determinate"
          value={value}
        />,
      );

      const bar = screen.getByRole("progressbar", { name: "Upload progress" });
      const svg = getSvg(bar);
      const svgClasses = classTokens(svg);
      const [, arc] = getCircles(svg);
      const dashArray = Number(arc.getAttribute("stroke-dasharray"));
      const dashOffset = Number(arc.getAttribute("stroke-dashoffset"));

      expect(bar.getAttribute("aria-valuemin")).toBe("0");
      expect(bar.getAttribute("aria-valuemax")).toBe("100");
      expect(bar.getAttribute("aria-valuenow")).toBe(expectedNow);
      expect(svgClasses).not.toContain("animate-spin");
      expect(svgClasses).not.toContain("motion-reduce:animate-none");
      expect(dashOffset).toBeCloseTo(dashArray * (1 - value / 100), 5);
    },
  );

  it("defaults determinate value to 0 when value is omitted", () => {
    render(<CircularProgress aria-label="Progress" variant="determinate" />);

    const bar = screen.getByRole("progressbar", { name: "Progress" });

    expect(bar.getAttribute("aria-valuenow")).toBe("0");
    expect(classTokens(getSvg(bar))).not.toContain("animate-spin");
  });

  it.each([
    { consumer: "Button while loading", ui: <Button loading>Save</Button> },
    {
      consumer: "TraceItem while running",
      ui: (
        <Trace>
          <TraceItem title="Build" status="running" />
        </Trace>
      ),
    },
    { consumer: "Marker while loading", ui: <Marker loading>Working</Marker> },
  ])(
    "applies spin and reduced-motion override when embedded in $consumer",
    ({ ui }) => {
      render(ui);

      const bar = screen.getByRole("progressbar", { hidden: true });
      const svg = getSvg(bar);
      const svgClasses = classTokens(svg);

      expect(bar.getAttribute("aria-valuenow")).toBeNull();
      expect(svgClasses).toContain("animate-spin");
      expect(svgClasses).toContain("motion-reduce:animate-none");
    },
  );
});
