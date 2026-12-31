import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type DataSource,
  type GetRowsResponse,
} from "../../../features/data-source/types";
import { DataTable } from "../../../index";
import { SHELL_LABELS } from "../../../labels/shell";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Person = { id: number; name: string; team: string };

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Ann", team: "red" },
  { id: 2, name: "Ben", team: "red" },
  { id: 3, name: "Cid", team: "blue" },
  { id: 4, name: "Dee", team: "blue" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "team", headerName: "Team" },
];

afterEach(cleanup);

function renderTable(props: Partial<DataTableProps<Person>>) {
  render(<DataTable<Person> label="People" columns={COLUMNS} {...props} />);
}

const queryButton = (name: string) => screen.queryByRole("button", { name });

const expectNoPageButtons = () => {
  expect(queryButton(SHELL_LABELS.nextPage)).toBeNull();
  expect(queryButton(SHELL_LABELS.previousPage)).toBeNull();
};

describe("the footer of a table without pages", () => {
  it.each<[string, Partial<DataTableProps<Person>>, number]>([
    [
      "a large number",
      {
        rows: PEOPLE,
        pagination: false,
        paginationMode: "server",
        rowCount: 1000,
      },
      1000,
    ],
    ["one row", { rows: PEOPLE.slice(0, 1), pagination: false }, 1],
    [
      "the rows inside of closed groups",
      { rows: PEOPLE, pagination: false, rowGroupingModel: ["team"] },
      4,
    ],
  ])("counts %s", (_case, props, count) => {
    renderTable(props);

    expect(screen.getByText(SHELL_LABELS.totalRows(count))).toBeDefined();
    expectNoPageButtons();
  });

  it("has no page buttons for a list that loads while it scrolls", async () => {
    const dataSource: DataSource<Person> = {
      getRows: async () => ({ rows: PEOPLE, rowCount: 4 }),
    };
    renderTable({ dataSource, lazyLoading: true });

    expect(await screen.findByText("Ann")).toBeDefined();
    expect(screen.getByText(SHELL_LABELS.totalRows(4))).toBeDefined();
    expectNoPageButtons();
  });
});

/** A data source whose answers the test gives one by one. */
function createSource() {
  const answers: Array<{
    resolve: (response: GetRowsResponse<Person>) => void;
    reject: (error: Error) => void;
  }> = [];
  const getRows = vi.fn<DataSource<Person>["getRows"]>(
    () =>
      new Promise((resolve, reject) => {
        answers.push({ resolve, reject });
      }),
  );
  const answer = (index: number) => {
    const found = answers[index];
    if (found === undefined) throw new Error(`no request ${index}`);
    return found;
  };
  return { dataSource: { getRows }, getRows, answer };
}

const PAGE_PROPS: Partial<DataTableProps<Person>> = {
  pageSizeOptions: [2],
  initialState: { pagination: { paginationModel: { pageSize: 2 } } },
};

// A button that keeps the focus says `aria-disabled` in place of `disabled`.
const isNextDisabled = () => {
  const button = screen.getByRole("button", { name: SHELL_LABELS.nextPage });
  return (
    button.hasAttribute("disabled") ||
    button.getAttribute("aria-disabled") === "true"
  );
};

/** Whether the footer shows which rows the page has, for example "1–2 of more than 2". */
function showsRange() {
  const range = screen.queryByText(/of more than/);
  return range != null && !range.classList.contains("invisible");
}

describe("the footer of a server that does not count its rows", () => {
  it("shows no range and no next page during the first load and after a failure", async () => {
    const { dataSource, getRows, answer } = createSource();
    renderTable({ ...PAGE_PROPS, dataSource });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));

    expect(showsRange()).toBe(false);
    expect(isNextDisabled()).toBe(true);

    await act(async () => answer(0).reject(new Error("offline")));

    expect(showsRange()).toBe(false);
    expect(isNextDisabled()).toBe(true);
  });

  // Decision 7: with an unknown row count, Next is disabled while a page loads.
  it("disables the next button while a later page loads", async () => {
    const user = userEvent.setup();
    const { dataSource, getRows, answer } = createSource();
    renderTable({ ...PAGE_PROPS, dataSource });
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(1));
    await act(async () =>
      answer(0).resolve({
        rows: PEOPLE.slice(0, 2),
        pageInfo: { hasNextPage: true },
      }),
    );
    expect(showsRange()).toBe(true);

    await user.click(
      screen.getByRole("button", { name: SHELL_LABELS.nextPage }),
    );
    await vi.waitFor(() => expect(getRows).toHaveBeenCalledTimes(2));

    expect(isNextDisabled()).toBe(true);
  });
});
