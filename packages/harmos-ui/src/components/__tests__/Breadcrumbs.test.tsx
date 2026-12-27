import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Breadcrumbs from "../Breadcrumbs";

afterEach(() => {
  cleanup();
});

function renderBreadcrumbs(direction: "ltr" | "rtl") {
  const ui = (
    <Breadcrumbs>
      <a href="/">Home</a>
      <a href="/docs">Docs</a>
      <span>API</span>
    </Breadcrumbs>
  );
  return render(direction === "rtl" ? <div dir="rtl">{ui}</div> : ui);
}

describe("Breadcrumbs", () => {
  describe.each(["ltr", "rtl"] as const)("in %s direction", (direction) => {
    it("applies rtl:-scale-x-100 without unconditional flip to each default separator icon", () => {
      renderBreadcrumbs(direction);

      const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
      const separators = nav.querySelectorAll('li[aria-hidden="true"]');

      expect(separators).toHaveLength(2);
      for (const separator of separators) {
        const svg = separator.querySelector("svg");
        expect(svg).not.toBeNull();
        if (!svg) continue;
        expect(svg.classList.contains("rtl:-scale-x-100")).toBe(true);
        expect(svg.classList.contains("-scale-x-100")).toBe(false);
      }
    });
  });

  it("renders a text separator between items without an svg icon", () => {
    render(
      <Breadcrumbs separator="/">
        <a href="/">Home</a>
        <a href="/docs">Docs</a>
        <span>API</span>
      </Breadcrumbs>,
    );

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const separators = nav.querySelectorAll('li[aria-hidden="true"]');

    expect(separators).toHaveLength(2);
    for (const separator of separators) {
      expect(separator.textContent).toBe("/");
      expect(separator.querySelector("svg")).toBeNull();
      expect(separator.classList.contains("rtl:-scale-x-100")).toBe(false);
    }
  });

  it("renders a custom element separator verbatim without rtl:-scale-x-100", () => {
    render(
      <Breadcrumbs separator={<span data-testid="sep">{"->"}</span>}>
        <a href="/">Home</a>
        <a href="/docs">Docs</a>
        <span>API</span>
      </Breadcrumbs>,
    );

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const separators = screen.getAllByTestId("sep");

    expect(separators).toHaveLength(2);
    expect(nav.querySelectorAll("svg")).toHaveLength(0);
    for (const separator of separators) {
      expect(separator.textContent).toBe("->");
      expect(separator.classList.contains("rtl:-scale-x-100")).toBe(false);
      expect(separator.classList.contains("-scale-x-100")).toBe(false);
      expect(
        separator.parentElement?.classList.contains("rtl:-scale-x-100"),
      ).toBe(false);
    }
  });

  it("marks only the last item with aria-current page", () => {
    renderBreadcrumbs("ltr");

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const items = Array.from(
      nav.querySelectorAll('li:not([aria-hidden="true"])'),
    );

    expect(items).toHaveLength(3);
    const [first, second, last] = items;
    expect(first?.getAttribute("aria-current")).toBeNull();
    expect(second?.getAttribute("aria-current")).toBeNull();
    expect(last?.getAttribute("aria-current")).toBe("page");
  });

  it("renders no separators and marks the single item as current", () => {
    render(
      <Breadcrumbs>
        <span>Home</span>
      </Breadcrumbs>,
    );

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const separators = nav.querySelectorAll('li[aria-hidden="true"]');
    const items = Array.from(
      nav.querySelectorAll('li:not([aria-hidden="true"])'),
    );

    expect(separators).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0]?.getAttribute("aria-current")).toBe("page");
  });
});
