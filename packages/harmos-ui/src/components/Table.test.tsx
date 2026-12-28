import { type FormEvent } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Table, {
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableRow,
  TableSortLabel,
} from "./Table";

afterEach(cleanup);

describe("TableCell", () => {
  it("is a column header in a head, and a cell in a body and a footer", () => {
    render(
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Ana</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>One person</TableCell>
          </TableRow>
        </TableFooter>
      </Table>,
    );

    const header = screen.getByRole("columnheader", { name: "Name" });
    expect(header.tagName).toBe("TH");
    expect(header.getAttribute("scope")).toBe("col");
    const cells = screen.getAllByRole("cell");
    expect(cells.map((cell) => [cell.tagName, cell.textContent])).toEqual([
      ["TD", "Ana"],
      ["TD", "One person"],
    ]);
    expect(cells.some((cell) => cell.hasAttribute("scope"))).toBe(false);
  });

  it("passes the props of the app to the header, and scope replaces its own", () => {
    render(
      <Table>
        <TableHead>
          <TableRow>
            <TableCell scope="colgroup" colSpan={2} aria-sort="ascending">
              Name
            </TableCell>
          </TableRow>
        </TableHead>
      </Table>,
    );

    const header = screen.getByText("Name");
    expect(header.getAttribute("scope")).toBe("colgroup");
    expect(header.getAttribute("colspan")).toBe("2");
    expect(header.getAttribute("aria-sort")).toBe("ascending");
  });
});

describe("TableRow", () => {
  it("marks only the selected row, and passes a press to the app", async () => {
    const onClick = vi.fn();
    render(
      <Table>
        <TableBody>
          <TableRow selected onClick={onClick}>
            <TableCell>Ana</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Ben</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const rows = screen.getAllByRole("row");
    expect(rows.map((row) => row.hasAttribute("data-selected"))).toEqual([
      true,
      false,
    ]);

    await userEvent.setup().click(screen.getByText("Ana"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("TableSortLabel", () => {
  it.each([
    { title: "of a column without a sort", props: {} },
    {
      title: "of a column that sorts up",
      props: { active: true, direction: "asc" as const },
    },
    {
      title: "of a column that sorts down",
      props: { active: true, direction: "desc" as const },
    },
  ])(
    "is a button $title that calls onClick and sends no form",
    async ({ props }) => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <TableSortLabel {...props} onClick={onClick}>
            Name
          </TableSortLabel>
        </form>,
      );
      const button = screen.getByRole("button", { name: "Name" });

      await user.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);

      // The press moved the focus to the button.
      await user.keyboard("{Enter}");
      expect(onClick).toHaveBeenCalledTimes(2);
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("does not call onClick while it is disabled", async () => {
    const onClick = vi.fn();
    render(
      <TableSortLabel disabled onClick={onClick}>
        Name
      </TableSortLabel>,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Name" }));

    expect(onClick).not.toHaveBeenCalled();
  });
});
