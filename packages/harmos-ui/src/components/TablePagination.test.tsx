import { type ComponentProps, useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TablePagination from "./TablePagination";

afterEach(() => {
  cleanup();
});

function renderTablePagination(direction: "ltr" | "rtl") {
  const ui = (
    <TablePagination
      count={50}
      page={1}
      rowsPerPage={10}
      onPageChange={vi.fn()}
      onRowsPerPageChange={vi.fn()}
    />
  );
  return render(direction === "rtl" ? <div dir="rtl">{ui}</div> : ui);
}

interface ThreePagesProps {
  start: number;
  onPageChange: (page: number) => void;
}

/** An app with 30 rows on three pages that shows the page that the person picks. */
function ThreePages({ start, onPageChange }: ThreePagesProps) {
  const [page, setPage] = useState(start);
  return (
    <TablePagination
      count={30}
      page={page}
      rowsPerPage={10}
      onPageChange={(next) => {
        onPageChange(next);
        setPage(next);
      }}
      onRowsPerPageChange={vi.fn()}
    />
  );
}

describe("TablePagination", () => {
  describe.each(["ltr", "rtl"] as const)("in %s direction", (direction) => {
    it.each(["Previous page", "Next page"])(
      "applies rtl:-scale-x-100 without unconditional flip to %s icon",
      (label) => {
        renderTablePagination(direction);

        const button = screen.getByRole("button", { name: label });
        const svg = button.querySelector("svg");

        expect(svg).not.toBeNull();
        if (!svg) return;
        expect(svg.classList.contains("rtl:-scale-x-100")).toBe(true);
        expect(svg.classList.contains("-scale-x-100")).toBe(false);
      },
    );
  });

  it.each([
    { label: "Previous page", expected: 0 },
    { label: "Next page", expected: 2 },
  ])(
    "calls onPageChange with $expected when clicking $label",
    async ({ label, expected }) => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      render(
        <TablePagination
          count={50}
          page={1}
          rowsPerPage={10}
          onPageChange={onPageChange}
          onRowsPerPageChange={vi.fn()}
        />,
      );

      await user.click(screen.getByRole("button", { name: label }));

      expect(onPageChange).toHaveBeenCalledTimes(1);
      expect(onPageChange).toHaveBeenCalledWith(expected);
    },
  );

  it.each([
    { count: 50, page: 0, previousDisabled: true, nextDisabled: false },
    { count: 50, page: 4, previousDisabled: false, nextDisabled: true },
    { count: 0, page: 0, previousDisabled: true, nextDisabled: true },
  ])(
    "disables navigation buttons at boundaries for count=$count page=$page",
    async ({ count, page, previousDisabled, nextDisabled }) => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      render(
        <TablePagination
          count={count}
          page={page}
          rowsPerPage={10}
          onPageChange={onPageChange}
          onRowsPerPageChange={vi.fn()}
        />,
      );

      const steps = [
        { label: "Previous page", isDisabled: previousDisabled },
        { label: "Next page", isDisabled: nextDisabled },
      ];
      for (const { label, isDisabled } of steps) {
        const button = screen.getByRole("button", { name: label });
        const isMarked = button.getAttribute("aria-disabled") === "true";
        expect(isMarked).toBe(isDisabled);
        expect(button.hasAttribute("disabled")).toBe(false);
        if (isDisabled) await user.click(button);
      }
      expect(onPageChange).not.toHaveBeenCalled();
    },
  );

  it.each([
    { label: "Next page", start: 0, calls: [[1], [2]] },
    { label: "Previous page", start: 2, calls: [[1], [0]] },
  ])(
    "keeps the focus on $label when a press on it disables it",
    async ({ label, start, calls }) => {
      const user = userEvent.setup();
      const onPageChange = vi.fn();
      render(<ThreePages start={start} onPageChange={onPageChange} />);
      const button = screen.getByRole("button", { name: label });

      for (const _ of calls) await user.click(button);

      expect(onPageChange.mock.calls).toEqual(calls);
      expect(button.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).toBe(button);
      // jsdom leaves the focus on a native disabled button, and a browser takes it away.
      expect(button.hasAttribute("disabled")).toBe(false);
    },
  );

  it("respects custom previousLabel and nextLabel while keeping mirrored icons", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <TablePagination
        count={50}
        page={1}
        rowsPerPage={10}
        previousLabel="Back"
        nextLabel="Forward"
        onPageChange={onPageChange}
        onRowsPerPageChange={vi.fn()}
      />,
    );

    const previous = screen.getByRole("button", { name: "Back" });
    const next = screen.getByRole("button", { name: "Forward" });
    expect(
      previous.querySelector("svg")?.classList.contains("rtl:-scale-x-100"),
    ).toBe(true);
    expect(
      next.querySelector("svg")?.classList.contains("rtl:-scale-x-100"),
    ).toBe(true);

    await user.click(previous);
    await user.click(next);

    expect(onPageChange.mock.calls).toEqual([[0], [2]]);
  });
});

describe("TablePagination page size", () => {
  const openPageSizes = async (
    props: Partial<ComponentProps<typeof TablePagination>> = {},
  ) => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onRowsPerPageChange = vi.fn();
    render(
      <TablePagination
        count={50}
        page={1}
        rowsPerPage={10}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        {...props}
      />,
    );
    const select = screen.getByRole("combobox", {
      name: props.labelRowsPerPage ?? "Rows per page",
    });
    await user.click(select);
    await screen.findByRole("listbox");
    return { user, select, onPageChange, onRowsPerPageChange };
  };

  const optionTexts = () =>
    screen.getAllByRole("option").map((option) => option.textContent);

  it("calls onRowsPerPageChange once with the picked number", async () => {
    const { user, select, onPageChange, onRowsPerPageChange } =
      await openPageSizes();
    expect(select.textContent).toBe("10");
    expect(optionTexts()).toEqual(["10", "25", "50", "100"]);

    await user.click(screen.getByRole("option", { name: "25" }));

    expect(onRowsPerPageChange.mock.calls).toEqual([[25]]);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it("offers the page sizes of the app under its own label", async () => {
    await openPageSizes({
      labelRowsPerPage: "Orders per page",
      rowsPerPageOptions: [10, 20],
    });

    expect(optionTexts()).toEqual(["10", "20"]);
  });

  it("renders the page size Select box with px-2.5 and not px-3", () => {
    render(
      <TablePagination
        count={50}
        page={1}
        rowsPerPage={10}
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
      />,
    );

    const classes = [
      ...screen.getByRole("combobox", { name: "Rows per page" }).classList,
    ];

    expect(classes).toContain("px-2.5");
    expect(classes).not.toContain("px-3");
  });
});

describe("TablePagination range", () => {
  it.each([
    { count: 42, page: 0, text: "1–10 of 42" },
    { count: 42, page: 4, text: "41–42 of 42" },
    { count: 0, page: 0, text: "0–0 of 0" },
  ])("shows $text on page $page", ({ count, page, text }) => {
    render(
      <TablePagination
        count={count}
        page={page}
        rowsPerPage={10}
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText(text)).toBeDefined();
  });

  it("shows the text that labelDisplayedRows makes of the range", () => {
    render(
      <TablePagination
        count={42}
        page={1}
        rowsPerPage={10}
        labelDisplayedRows={({ from, to, count }) =>
          `Orders ${from} to ${to}, ${count} in all`
        }
        onPageChange={vi.fn()}
        onRowsPerPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Orders 11 to 20, 42 in all")).toBeDefined();
  });
});
