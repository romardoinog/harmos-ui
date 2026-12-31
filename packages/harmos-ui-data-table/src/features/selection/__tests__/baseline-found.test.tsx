import { createRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHECK_FIELD } from "../../../core/fields";
import { DataTable } from "../../../index";
import { type DataTableApi } from "../../../types/api";
import { type DataTableProps } from "../../../types/props";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { GROUPING_FIELD } from "../../tree/types";
import parseDateText from "../utils/parse-date-text";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Writes 31 January 2026 and a time, with the parts of the date in the order of this computer. */
function writeShownDate(time: string) {
  const parts = new Intl.DateTimeFormat().formatToParts(new Date(2026, 0, 31));
  return `${parts.map(({ value }) => value).join("")} ${time}`;
}

describe("a pasted date with a time", () => {
  it.each([
    ["3:05PM", 15, 5],
    ["12:10AM", 0, 10],
    ["3:05 PM", 15, 5],
    ["3:05 p.m.", 15, 5],
  ])("reads the time %s", (time, hour, minute) => {
    expect(parseDateText(writeShownDate(time))).toEqual(
      new Date(2026, 0, 31, hour, minute),
    );
  });
});

describe("a pasted ISO text", () => {
  it.each([
    "2026-02-31T00:00:00",
    "2026-02-31T00:00:00Z",
    "2026-04-31T10:00:00+02:00",
  ])("is no date if its day does not exist: %s", (text) => {
    expect(parseDateText(text)).toBeNull();
  });

  it.each([
    ["2026-02-28T23:30:00Z", new Date(Date.UTC(2026, 1, 28, 23, 30))],
    ["2026-01-01T00:30:00+05:00", new Date(Date.UTC(2025, 11, 31, 19, 30))],
    ["2024-02-29T00:00:00", new Date(2024, 1, 29)],
  ])("is the exact moment of %s", (text, moment) => {
    expect(parseDateText(text)).toEqual(moment);
  });
});

type Person = { id: number; name: string; team: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "", team: "Red" },
  { id: 2, name: "Ben", team: "Red" },
];

/** Shows a table with checkboxes and no selected row, and moves the focus to one cell. */
async function focusCell(
  getCell: (api: DataTableApi<Person>) => { id: RowId; field: string },
  props: Partial<DataTableProps<Person>> = {},
) {
  // It also gives the page a clipboard.
  const user = userEvent.setup();
  const writeText = vi.spyOn(navigator.clipboard, "writeText");
  const apiRef = createRef<DataTableApi<Person>>();
  render(
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={[{ field: "name" }, { field: "team" }]}
      rowSelection
      checkboxSelection
      apiRef={apiRef}
      {...props}
    />,
  );
  const api = apiRef.current;
  if (api == null) throw new Error("The table gave no api.");
  const { id, field } = getCell(api);
  await act(async () => api.setCellFocus(id, field));
  const cell = api.getCellElement(id, field);
  expect(cell?.contains(document.activeElement)).toBe(true);
  expect(api.getSelectedRows().size).toBe(0);
  return { user, api, writeText };
}

type Copy = (user: UserEvent, api: DataTableApi<Person>) => Promise<void>;

const COPIES: ReadonlyArray<[string, Copy]> = [
  ["Ctrl+C", (user) => user.keyboard("{Control>}c{/Control}")],
  ["copySelection", (_user, api) => act(() => api.copySelection())],
];

describe.each(COPIES)("a copy of one cell with %s", (_name, copy) => {
  it("leaves the clipboard alone on the checkbox of a row", async () => {
    const { user, api, writeText } = await focusCell(() => ({
      id: 2,
      field: CHECK_FIELD,
    }));

    await copy(user, api);

    expect(writeText).not.toHaveBeenCalled();
  });

  it("writes an empty text for an empty cell", async () => {
    const { user, api, writeText } = await focusCell(() => ({
      id: 1,
      field: "name",
    }));

    await copy(user, api);

    expect(writeText.mock.calls).toEqual([[""]]);
  });

  it("writes the shown name of a group", async () => {
    const { user, api, writeText } = await focusCell(
      ({ getRowNode }) => {
        const id = getRowNode(ROOT_ROW_ID)?.children?.[0];
        if (id === undefined) throw new Error("The table has no group.");
        return { id, field: GROUPING_FIELD };
      },
      { rowGroupingModel: ["team"] },
    );

    await copy(user, api);

    expect(writeText.mock.calls).toEqual([["Red"]]);
  });
});
