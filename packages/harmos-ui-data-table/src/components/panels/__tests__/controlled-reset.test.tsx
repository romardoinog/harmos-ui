import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type ColumnVisibilityModel } from "../../../features/columns/types";
import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";

const PEOPLE = [{ id: 1, name: "Alice", age: 30 }];

const COLUMNS = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age" },
];

afterEach(cleanup);

function ControlledTable({
  onChange,
}: {
  onChange: (model: ColumnVisibilityModel) => void;
}) {
  const [model, setModel] = useState<ColumnVisibilityModel>({ age: false });
  return (
    <DataTable
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      initialState={{ openPanel: "columns" }}
      columnVisibilityModel={model}
      onColumnVisibilityModelChange={(next) => {
        onChange(next);
        setModel(next);
      }}
    />
  );
}

const toggle = (name: string) =>
  screen.queryByRole("checkbox", { name }) ??
  screen.getByRole("switch", { name });

const queryHeader = (title: string) =>
  screen.queryByRole("columnheader", {
    name: new RegExp(`^${title}`),
    hidden: true,
  });

describe("Reset with a controlled columnVisibilityModel", () => {
  it("asks for the model that the table started with", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(model: ColumnVisibilityModel) => void>();
    render(<ControlledTable onChange={onChange} />);
    // The panel loads its code at the first use.
    await screen.findByRole("dialog", { name: PANELS_LABELS.columns });
    await user.click(toggle("Age"));
    await user.click(toggle("Name"));

    await user.click(
      screen.getByRole("button", { name: PANELS_LABELS.resetColumns }),
    );

    expect(onChange.mock.lastCall?.[0]).toEqual({ age: false });
    expect(queryHeader("Name")).not.toBeNull();
    expect(queryHeader("Age")).toBeNull();
  });
});
