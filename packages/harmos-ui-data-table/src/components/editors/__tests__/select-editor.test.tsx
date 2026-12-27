import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";

type Person = { id: number; role: string };

afterEach(cleanup);

function renderRoles() {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable<Person>
      label="People"
      rows={[{ id: 1, role: "dev" }]}
      columns={[
        {
          field: "role",
          headerName: "Role",
          type: "singleSelect",
          valueOptions: [
            { value: "dev", label: "Developer" },
            { value: "ops", label: "Operator" },
          ],
          editable: true,
        },
      ]}
      apiRef={apiRef}
    />,
  );
  const element = apiRef.current?.getCellElement(1, "role") ?? null;
  if (element == null) throw new Error("There is no role cell.");
  return { user, cell: element };
}

describe("the singleSelect editor", () => {
  it.each<{
    name: string;
    open: (user: UserEvent, cell: HTMLElement) => Promise<void>;
  }>([
    { name: "a double click", open: (user, cell) => user.dblClick(cell) },
    {
      name: "Enter",
      async open(user, cell) {
        await user.click(cell);
        await user.keyboard("{Enter}");
      },
    },
    {
      name: "a double tap",
      open: (user, cell) =>
        user.pointer([
          { keys: "[TouchA]", target: cell },
          { keys: "[TouchA]", target: cell },
        ]),
    },
  ])("shows its choices at once after $name", async ({ open }) => {
    const { user, cell } = renderRoles();

    await open(user, cell);

    expect(
      await screen.findByRole("option", { name: "Operator" }),
    ).toBeDefined();
  });
});
