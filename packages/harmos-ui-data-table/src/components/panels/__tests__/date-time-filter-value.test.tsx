import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { type FilterItem } from "../../../features/filtering/types";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

// Set before the first `Date` of this file, so each date reads the same zone.
const previousZone = process.env.TZ;
process.env.TZ = "Asia/Manila";

type Meeting = { id: number; name: string; day: Date; startsAt: Date };

const COLUMNS: ReadonlyArray<DataTableColumn<Meeting>> = [
  { field: "name", headerName: "Name" },
  { field: "day", headerName: "Day", type: "date" },
  { field: "startsAt", headerName: "Starts at", type: "dateTime" },
];

// Midnight of 31 December 2026 in `Asia/Manila`, as the UTC ISO text.
const MIDNIGHT = "2026-12-30T16:00:00.000Z";

const toMeeting = (id: number, name: string, time: string): Meeting => ({
  id,
  name,
  day: new Date(time),
  startsAt: new Date(time),
});

const MEETINGS: ReadonlyArray<Meeting> = [
  toMeeting(1, "Same minute", "2026-12-30T16:00:59.000Z"),
  toMeeting(2, "Next minute", "2026-12-30T16:01:00.000Z"),
];

afterEach(cleanup);

afterAll(() => {
  // An assignment of `undefined` would store the text "undefined".
  if (previousZone == null) Reflect.deleteProperty(process.env, "TZ");
  else process.env.TZ = previousZone;
});

function renderTable(props: Partial<DataTableProps<Meeting>>) {
  render(
    <DataTable<Meeting>
      label="Meetings"
      rows={MEETINGS}
      columns={COLUMNS}
      showToolbar
      {...props}
    />,
  );
}

/** Opens the filter panel with one `is` rule, and returns the field of its value. */
async function renderRule(field: "day" | "startsAt", value?: string) {
  const onChange =
    vi.fn<NonNullable<DataTableProps<Meeting>["onFilterModelChange"]>>();
  const item: FilterItem = { id: 1, field, operator: "is", value };
  renderTable({
    initialState: {
      filter: { filterModel: { items: [item] } },
      openPanel: "filters",
    },
    onFilterModelChange: onChange,
  });
  // The panel loads its code at the first use, so the test waits for the field.
  const input = await screen.findByLabelText<HTMLInputElement>(
    PANELS_LABELS.filterValue,
  );
  const lastRule = () => {
    const rule = onChange.mock.lastCall?.[0].items[0];
    if (rule == null) throw new Error("no rule reached onFilterModelChange");
    return rule;
  };
  /** Types a text and leaves the field, which applies the text at once. */
  const enter = (text: string) => {
    fireEvent.change(input, { target: { value: text } });
    fireEvent.blur(input);
  };
  return { input, enter, lastRule };
}

const queryName = (name: string) => screen.queryByRole("gridcell", { name });

describe("the value of a dateTime filter rule", () => {
  it.each([
    ["2026-12-31T00:00", MIDNIGHT],
    ["2026-06-15T13:45", "2026-06-15T05:45:00.000Z"],
  ])(
    "holds the typed local time %s as the UTC ISO text %s",
    async (typed, stored) => {
      const { input, enter, lastRule } = await renderRule("startsAt");

      enter(typed);

      await waitFor(() => expect(lastRule().value).toBe(stored));
      expect(input.value).toBe(typed);
    },
  );

  it("holds a day of a date column as the typed day", async () => {
    const { enter, lastRule } = await renderRule("day");

    enter("2026-12-31");

    await waitFor(() => expect(lastRule().value).toBe("2026-12-31"));
  });

  it.each([
    ["a UTC ISO text", MIDNIGHT, "2026-12-31T00:00"],
    ["the old local text", "2026-12-31T08:30", "2026-12-31T08:30"],
  ])(
    "shows a stored value in the form of %s as local time",
    async (_form, stored, shown) => {
      const { input } = await renderRule("startsAt", stored);

      expect(input.type).toBe("datetime-local");
      expect(input.value).toBe(shown);
    },
  );

  it("keeps the rows of the stored minute and hides the ones of the next minute", () => {
    renderTable({
      initialState: {
        filter: {
          filterModel: {
            items: [
              { id: 1, field: "startsAt", operator: "is", value: MIDNIGHT },
            ],
          },
        },
      },
    });

    expect(queryName("Same minute")).not.toBeNull();
    expect(queryName("Next minute")).toBeNull();
  });

  it("leaves the rule without a value after the field is emptied", async () => {
    const { input, enter, lastRule } = await renderRule("startsAt");
    enter("2026-12-31T00:00");
    await waitFor(() => expect(lastRule().value).toBe(MIDNIGHT));

    enter("");

    await waitFor(() => expect(lastRule().value ?? null).toBeNull());
    expect(input.value).toBe("");
  });

  it("holds a typed time with seconds as the UTC ISO text", async () => {
    const { enter, lastRule } = await renderRule("startsAt");

    enter("2026-12-31T00:00:30");

    await waitFor(() =>
      expect(lastRule().value).toBe("2026-12-30T16:00:30.000Z"),
    );
  });

  it("holds the time typed into a header filter as the UTC ISO text", async () => {
    const onChange =
      vi.fn<NonNullable<DataTableProps<Meeting>["onFilterModelChange"]>>();
    renderTable({ headerFilters: true, onFilterModelChange: onChange });
    // The cell around the field has the same name, so the query asks for the input.
    const input = await screen.findByLabelText<HTMLInputElement>(
      HEADER_LABELS.headerFilter("Starts at"),
      { selector: "input" },
    );
    expect(input.type).toBe("datetime-local");

    fireEvent.change(input, { target: { value: "2026-12-31T00:00" } });
    fireEvent.blur(input);

    await waitFor(() =>
      expect(onChange.mock.lastCall?.[0].items[0]).toMatchObject({
        field: "startsAt",
        value: MIDNIGHT,
      }),
    );
  });
});

describe("a dateTime rule value that the app set without a zone", () => {
  const LOCAL_TEXT = "2026-12-31T00:00";
  const RULE: FilterItem = {
    id: 1,
    field: "startsAt",
    operator: "is",
    value: LOCAL_TEXT,
  };

  /** Waits for the field of the rule, and leaves it without typing. */
  async function showAndLeaveField() {
    const input = await screen.findByLabelText<HTMLInputElement>(
      PANELS_LABELS.filterValue,
    );
    await waitFor(() => expect(input.value).toBe(LOCAL_TEXT));
    fireEvent.focus(input);
    fireEvent.blur(input);
  }

  it("stays in the model of `initialState` while nobody types", async () => {
    const apiRef = createRef<DataTableApi<Meeting>>();
    const onChange =
      vi.fn<NonNullable<DataTableProps<Meeting>["onFilterModelChange"]>>();
    renderTable({
      apiRef,
      initialState: {
        filter: { filterModel: { items: [RULE] } },
        openPanel: "filters",
      },
      onFilterModelChange: onChange,
    });

    await showAndLeaveField();

    expect(onChange).not.toHaveBeenCalled();
    expect(apiRef.current?.getFilterModel().items[0]?.value).toBe(LOCAL_TEXT);
  });

  it("stays in the model of `setFilterModel` while nobody types", async () => {
    const apiRef = createRef<DataTableApi<Meeting>>();
    const onChange =
      vi.fn<NonNullable<DataTableProps<Meeting>["onFilterModelChange"]>>();
    renderTable({
      apiRef,
      initialState: { openPanel: "filters" },
      onFilterModelChange: onChange,
    });
    expect(onChange).not.toHaveBeenCalled();
    act(() => apiRef.current?.setFilterModel({ items: [RULE] }));

    await showAndLeaveField();

    // `setFilterModel` reports the change of the app. The field must report no other value.
    for (const [model] of onChange.mock.calls) {
      expect(model.items[0]?.value).toBe(LOCAL_TEXT);
    }
    expect(apiRef.current?.getFilterModel().items[0]?.value).toBe(LOCAL_TEXT);
  });
});
