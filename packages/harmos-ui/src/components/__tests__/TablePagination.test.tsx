import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TablePagination from "../TablePagination";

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
    ({ count, page, previousDisabled, nextDisabled }) => {
      render(
        <TablePagination
          count={count}
          page={page}
          rowsPerPage={10}
          onPageChange={vi.fn()}
          onRowsPerPageChange={vi.fn()}
        />,
      );

      const previous = screen.getByRole("button", { name: "Previous page" });
      const next = screen.getByRole("button", { name: "Next page" });

      expect(previous.hasAttribute("disabled")).toBe(previousDisabled);
      expect(next.hasAttribute("disabled")).toBe(nextDisabled);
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
