import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, expectTypeOf, it } from "vitest";

import Table, {
  TableBody,
  TableCell,
  type TableCellProps,
  TableHead,
  TableRow,
} from "../components/Table";
import createTheme, {
  type Theme,
  type ThemeOptions,
} from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";

afterEach(cleanup);

type CellDefaultProps = NonNullable<
  NonNullable<
    NonNullable<ThemeOptions["components"]>["TableCell"]
  >["defaultProps"]
>;

function renderTable(theme: Theme, size: "small" | "medium" = "medium") {
  render(
    <ThemeProvider theme={theme}>
      <Table size={size}>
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
      </Table>
    </ThemeProvider>,
  );
  return {
    head: screen.getByRole("columnheader"),
    body: screen.getByRole("cell"),
  };
}

describe("TableCell variants of the theme", () => {
  it("gives the classes of isHead true to the header cell only", () => {
    const theme = createTheme({
      components: {
        TableCell: {
          variants: [
            { props: { isHead: true }, classes: { root: "uppercase" } },
          ],
        },
      },
    });

    const { head, body } = renderTable(theme);

    expect([...head.classList]).toContain("uppercase");
    expect([...body.classList]).not.toContain("uppercase");
  });

  it("gives the classes of isHead false to the body cell only", () => {
    const theme = createTheme({
      components: {
        TableCell: {
          variants: [{ props: { isHead: false }, classes: { root: "italic" } }],
        },
      },
    });

    const { head, body } = renderTable(theme);

    expect([...body.classList]).toContain("italic");
    expect([...head.classList]).not.toContain("italic");
  });

  it("matches the size and the sticky header of the table", () => {
    const theme = createTheme({
      components: {
        TableCell: {
          variants: [
            {
              props: { isHead: true, size: "small" },
              classes: { root: "uppercase" },
            },
            {
              props: { stickyHeader: false, size: "small" },
              classes: { root: "italic" },
            },
            { props: { stickyHeader: true }, classes: { root: "underline" } },
          ],
        },
      },
    });

    const { head, body } = renderTable(theme, "small");

    expect([...head.classList]).toEqual(
      expect.arrayContaining(["uppercase", "italic"]),
    );
    expect([...body.classList]).toContain("italic");
    expect([...body.classList]).not.toContain("uppercase");
    expect([...body.classList]).not.toContain("underline");
  });
});

describe("The table state outside theme variants", () => {
  it("is not a prop of TableCell", () => {
    expectTypeOf<TableCellProps>().not.toHaveProperty("isHead");
    expectTypeOf<TableCellProps>().not.toHaveProperty("size");
    expectTypeOf<TableCellProps>().not.toHaveProperty("stickyHeader");
  });

  it("is not allowed in the default props of TableCell", () => {
    expectTypeOf<CellDefaultProps>().not.toHaveProperty("isHead");
    expectTypeOf<CellDefaultProps>().not.toHaveProperty("size");
    expectTypeOf<CellDefaultProps>().not.toHaveProperty("stickyHeader");
  });
});
