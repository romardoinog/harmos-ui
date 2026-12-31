import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";

afterEach(cleanup);

describe("disableColumnFilter with headerFilters", () => {
  it("takes the panel away while the header field keeps filtering", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        label="People"
        rows={[
          { id: 1, name: "cherry" },
          { id: 2, name: "banana" },
        ]}
        columns={[{ field: "name", headerName: "Name" }]}
        showToolbar
        headerFilters
        disableColumnFilter
      />,
    );
    const filtersButton = new RegExp(`^${PANELS_LABELS.filters}`);
    expect(screen.queryByRole("button", { name: filtersButton })).toBeNull();

    await user.type(
      screen.getByRole("textbox", {
        name: HEADER_LABELS.headerFilter("Name"),
      }),
      "an",
    );

    await waitFor(() => {
      expect(screen.queryByRole("gridcell", { name: "cherry" })).toBeNull();
    });
    expect(screen.getByRole("gridcell", { name: "banana" })).toBeDefined();
  });
});
