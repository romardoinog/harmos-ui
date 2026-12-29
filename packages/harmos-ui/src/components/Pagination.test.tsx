import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Pagination from "./Pagination";

afterEach(() => {
  cleanup();
});

function renderPagination(direction: "ltr" | "rtl") {
  const ui = (
    <Pagination
      page={5}
      count={10}
      showFirstButton
      showLastButton
      onChange={vi.fn()}
    />
  );
  return render(direction === "rtl" ? <div dir="rtl">{ui}</div> : ui);
}

interface ThreePagesProps {
  start: number;
  onChange: (page: number) => void;
}

/** An app with three pages that shows the page that the person picks. */
function ThreePages({ start, onChange }: ThreePagesProps) {
  const [page, setPage] = useState(start);
  return (
    <Pagination
      page={page}
      count={3}
      showFirstButton
      showLastButton
      onChange={(next) => {
        onChange(next);
        setPage(next);
      }}
    />
  );
}

describe("Pagination", () => {
  describe.each(["ltr", "rtl"] as const)("in %s direction", (direction) => {
    it.each(["First page", "Previous page", "Next page", "Last page"])(
      "applies rtl:-scale-x-100 without unconditional flip to %s icon",
      (label) => {
        renderPagination(direction);

        const button = screen.getByRole("button", { name: label });
        const svg = button.querySelector("svg");

        expect(svg).not.toBeNull();
        if (!svg) return;
        expect(svg.classList.contains("rtl:-scale-x-100")).toBe(true);
        expect(svg.classList.contains("-scale-x-100")).toBe(false);
      },
    );

    it("does not mirror ellipsis gap icons", () => {
      renderPagination(direction);

      const nav = screen.getByRole("navigation", { name: "Pagination" });
      const gaps = nav.querySelectorAll('li[aria-hidden="true"]');

      expect(gaps).toHaveLength(2);
      for (const gap of gaps) {
        const svg = gap.querySelector("svg");
        expect(svg).not.toBeNull();
        if (!svg) continue;
        expect(svg.classList.contains("rtl:-scale-x-100")).toBe(false);
        expect(svg.classList.contains("-scale-x-100")).toBe(false);
      }
    });
  });

  it.each([
    { label: "First page", expected: 1 },
    { label: "Previous page", expected: 4 },
    { label: "Next page", expected: 6 },
    { label: "Last page", expected: 10 },
    { label: "Page 6", expected: 6 },
  ])(
    "calls onChange with $expected when clicking $label",
    async ({ label, expected }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Pagination
          page={5}
          count={10}
          showFirstButton
          showLastButton
          onChange={onChange}
        />,
      );

      await user.click(screen.getByRole("button", { name: label }));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(expected);
    },
  );

  it("does not call onChange when clicking the current page", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Pagination page={5} count={10} onChange={onChange} />);

    const current = screen.getByRole("button", { name: "Page 5" });
    expect(current.getAttribute("aria-current")).toBe("page");

    await user.click(current);

    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    {
      page: 1,
      disabledLabels: ["First page", "Previous page"],
      enabledLabels: ["Next page", "Last page"],
    },
    {
      page: 10,
      disabledLabels: ["Next page", "Last page"],
      enabledLabels: ["First page", "Previous page"],
    },
  ])(
    "disables boundary navigation buttons on page $page",
    async ({ page, disabledLabels, enabledLabels }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <Pagination
          page={page}
          count={10}
          showFirstButton
          showLastButton
          onChange={onChange}
        />,
      );

      for (const label of enabledLabels) {
        const button = screen.getByRole("button", { name: label });
        expect(button.hasAttribute("disabled")).toBe(false);
        expect(button.getAttribute("aria-disabled")).not.toBe("true");
      }
      for (const label of disabledLabels) {
        const button = screen.getByRole("button", { name: label });
        expect(button.getAttribute("aria-disabled")).toBe("true");
        await user.click(button);
      }
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  it("gives each button the native disabled attribute with disabled", () => {
    render(
      <Pagination
        page={5}
        count={10}
        showFirstButton
        showLastButton
        disabled
        onChange={vi.fn()}
      />,
    );

    for (const button of screen.getAllByRole("button")) {
      expect(button.hasAttribute("disabled")).toBe(true);
    }
  });

  it.each([
    { label: "Next page", start: 1, calls: [[2], [3]] },
    { label: "Last page", start: 1, calls: [[3]] },
    { label: "Previous page", start: 3, calls: [[2], [1]] },
    { label: "First page", start: 3, calls: [[1]] },
  ])(
    "keeps the focus on $label when a press on it disables it",
    async ({ label, start, calls }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<ThreePages start={start} onChange={onChange} />);
      const button = screen.getByRole("button", { name: label });

      for (const _ of calls) await user.click(button);

      expect(onChange.mock.calls).toEqual(calls);
      expect(button.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).toBe(button);
      // jsdom leaves the focus on a native disabled button, and a browser takes it away.
      expect(button.hasAttribute("disabled")).toBe(false);
    },
  );

  it("respects custom labels for navigation and page buttons", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Pagination
        page={5}
        count={10}
        showFirstButton
        showLastButton
        labels={{
          first: "Start",
          previous: "Back",
          next: "Forward",
          last: "End",
          page: (page) => `Go to ${page}`,
        }}
        onChange={onChange}
      />,
    );

    for (const label of ["Start", "Back", "Forward", "End"]) {
      const svg = screen
        .getByRole("button", { name: label })
        .querySelector("svg");
      expect(svg?.classList.contains("rtl:-scale-x-100")).toBe(true);
    }

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Go to 6" }));

    expect(onChange.mock.calls).toEqual([[4], [6]]);
  });
});

describe("Pagination size classes", () => {
  const controlIcon = "[&>svg:not([class*='size-'])]:size-(--control-icon)";
  const sizeTokens = [
    {
      size: "small",
      item: [
        "min-h-8",
        "min-w-8",
        "gap-1.5",
        "rounded-xl",
        "px-1",
        "text-[0.8125rem]/5",
        "[--control-icon:1rem]",
        "pointer-coarse:min-h-11",
        "pointer-coarse:min-w-11",
        controlIcon,
      ],
      gap: [
        "min-h-8",
        "min-w-8",
        "gap-1.5",
        "rounded-xl",
        "px-1",
        "text-[0.8125rem]/5",
        "[--control-icon:1rem]",
        "pointer-coarse:min-h-11",
        controlIcon,
      ],
      removedPadding: "px-3",
    },
    {
      size: "medium",
      item: [
        "min-h-10",
        "min-w-10",
        "gap-2",
        "rounded-2xl",
        "px-1",
        "text-sm",
        "[--control-icon:1.125rem]",
        "pointer-coarse:min-h-11",
        "pointer-coarse:min-w-11",
        controlIcon,
      ],
      gap: [
        "min-h-10",
        "min-w-10",
        "gap-2",
        "rounded-2xl",
        "px-1",
        "text-sm",
        "[--control-icon:1.125rem]",
        "pointer-coarse:min-h-11",
        controlIcon,
      ],
      removedPadding: "px-4",
    },
    {
      size: "large",
      item: [
        "min-h-12",
        "min-w-12",
        "gap-2",
        "rounded-2xl",
        "px-1",
        "text-base",
        "[--control-icon:1.25rem]",
        "pointer-coarse:min-h-12",
        controlIcon,
      ],
      gap: [
        "min-h-12",
        "min-w-12",
        "gap-2",
        "rounded-2xl",
        "px-1",
        "text-base",
        "[--control-icon:1.25rem]",
        "pointer-coarse:min-h-12",
        controlIcon,
      ],
      removedPadding: "px-5",
    },
  ] as const;

  it.each(sizeTokens)(
    "keeps origin/main item and gap classes for size $size",
    ({ size, item, gap, removedPadding }) => {
      render(<Pagination page={5} count={10} size={size} onChange={vi.fn()} />);

      const itemClasses = [
        ...screen.getByRole("button", { name: "Page 5" }).classList,
      ];
      for (const token of item) {
        expect(itemClasses).toContain(token);
      }
      expect(itemClasses).not.toContain(removedPadding);

      const nav = screen.getByRole("navigation", { name: "Pagination" });
      const gapEl = nav.querySelector('li[aria-hidden="true"]');
      expect(gapEl).not.toBeNull();
      if (!gapEl) return;
      const gapClasses = [...gapEl.classList];
      for (const token of gap) {
        expect(gapClasses).toContain(token);
      }
      expect(gapClasses).not.toContain(removedPadding);
    },
  );
});
