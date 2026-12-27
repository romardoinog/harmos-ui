import createTheme from "@romardoinog/harmos-ui/createTheme";
import ThemeProvider from "@romardoinog/harmos-ui/theme";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";

const PEOPLE = [{ id: 1, name: "Ann" }];

const COLUMNS = [{ field: "name", headerName: "Name" }];

const THEME = createTheme({
  components: {
    DataTable: {
      defaultProps: {
        localeText: { selectRow: "Theme select", nextPage: "Theme next" },
      },
    },
  },
});

afterEach(cleanup);

describe("localeText of the theme and of a table", () => {
  // T4.2: hideFooterRowCount keeps the page buttons visible with a single row.
  it("takes each text from the table, then the theme, then English", () => {
    render(
      <ThemeProvider theme={THEME}>
        <DataTable
          label="People"
          rows={PEOPLE}
          columns={COLUMNS}
          checkboxSelection
          hideFooterRowCount
          localeText={{ nextPage: "Table next" }}
        />
      </ThemeProvider>,
    );

    expect(screen.getByRole("button", { name: "Table next" })).toBeDefined();
    expect(
      screen.getByRole("checkbox", { name: "Theme select" }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: SHELL_LABELS.previousPage }),
    ).toBeDefined();
    expect(screen.queryByRole("button", { name: "Theme next" })).toBeNull();
  });
});
