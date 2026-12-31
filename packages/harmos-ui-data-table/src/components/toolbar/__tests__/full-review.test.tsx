import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type FilterModel } from "../../../features/filtering/types";
import { DataTable } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableProps } from "../../../types/props";

interface Person {
  id: number;
  name: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
];

const COLUMNS = [{ field: "name", headerName: "Name" }];

const DEBOUNCE_MS = 20;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const buildTable = (props: Partial<DataTableProps<Person>>) => (
  <DataTable<Person>
    label="People"
    rows={PEOPLE}
    columns={COLUMNS}
    layout="table"
    showToolbar
    filterDebounceMs={DEBOUNCE_MS}
    {...props}
  />
);

const wait = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

const queryOpenButton = () =>
  screen.queryByRole("button", { name: PANELS_LABELS.search });

const getSearch = () =>
  screen.getByRole<HTMLInputElement>("searchbox", {
    name: PANELS_LABELS.search,
  });

function openSearch() {
  const button = queryOpenButton();
  if (button == null) throw new Error("no closed search");
  fireEvent.click(button);
  expect(document.activeElement).toBe(getSearch());
}

/** Adds each key to what the search shows, like a browser. */
function type(keys: string) {
  for (const key of keys) {
    const field = getSearch();
    fireEvent.change(field, { target: { value: field.value + key } });
  }
}

const toModel = (...quickFilterValues: Array<string>): FilterModel => ({
  items: [],
  quickFilterValues,
});

/** The app answers each change of the filter after `answerMs`, or never with null. */
function renderControlledSearch(answerMs: number | null) {
  const build = (filterModel: FilterModel) =>
    buildTable({
      filterModel,
      onFilterModelChange(model) {
        if (answerMs == null) return;
        setTimeout(() => show(model), answerMs);
      },
    });
  const view = render(build(toModel()));
  function show(model: FilterModel) {
    view.rerender(build(model));
  }
  openSearch();
  return { show };
}

describe("the text of the search in an app that controls the model", () => {
  it("keeps each key while the app answers after 80 ms", () => {
    renderControlledSearch(80);

    type("al");
    wait(50);
    expect(getSearch().value).toBe("al");
    type("i");
    expect(getSearch().value).toBe("ali");

    // The answer with "al" arrives here, 100 ms after the first keys.
    wait(50);
    expect(getSearch().value).toBe("ali");
    wait(200);
    expect(getSearch().value).toBe("ali");
  });

  it("stays until the field loses the focus if the app never answers", () => {
    renderControlledSearch(null);

    type("al");
    wait(200);
    expect(getSearch().value).toBe("al");

    fireEvent.blur(getSearch());

    expect(getSearch().value).toBe("");
  });

  it("gives way to a new model from outside", () => {
    const { show } = renderControlledSearch(null);
    type("al");
    wait(200);
    expect(getSearch().value).toBe("al");

    act(() => show(toModel("bob")));
    wait(200);

    expect(getSearch().value).toBe("bob");
  });
});

describe("Escape in the search while an input method composes", () => {
  it.each([
    { name: "a text", text: "al" },
    { name: "no text", text: "" },
  ])("neither closes nor clears the search with $name", ({ text }) => {
    render(buildTable({}));
    openSearch();
    type(text);
    wait(DEBOUNCE_MS);

    fireEvent.keyDown(getSearch(), { key: "Escape", isComposing: true });
    wait(DEBOUNCE_MS);

    expect(getSearch().value).toBe(text);
    // The button stands in place of the field while the search is closed.
    expect(queryOpenButton()).toBeNull();
  });
});

/** Collects each text that a screen reader gets, also one that another text replaces at once. */
function recordSpeech(): ReadonlyArray<string> {
  const region = document.querySelector('[aria-live="polite"]');
  if (region == null) throw new Error("no polite live region");
  const texts: Array<string> = [];
  const observer = new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) texts.push(node.textContent ?? "");
    }
  });
  observer.observe(region, { childList: true });
  return texts;
}

interface PeopleTableProps {
  rows: ReadonlyArray<Person>;
}

const PlainTable = ({ rows }: PeopleTableProps) => buildTable({ rows });

function ControlledTable({ rows }: PeopleTableProps) {
  const [filterModel, setFilterModel] = useState<FilterModel>(toModel());
  return buildTable({
    rows,
    filterModel,
    onFilterModelChange: setFilterModel,
  });
}

describe("the number of rows that a search leaves", () => {
  it.each([
    { name: "a table that keeps its filter", People: PlainTable },
    { name: "an app that controls the model", People: ControlledTable },
  ])(
    "is said once, and not again for new rows, in $name",
    async ({ People }) => {
      const { rerender } = render(<People rows={PEOPLE} />);
      const spoken = recordSpeech();

      fireEvent.change(getSearch(), { target: { value: "ali" } });
      // The observer of the live region reports in a microtask.
      await act(async () => wait(DEBOUNCE_MS));
      expect(spoken).toEqual(["1 of 2 rows"]);

      await act(async () =>
        rerender(<People rows={[...PEOPLE, { id: 3, name: "Alina" }]} />),
      );

      // The toolbar shows the new number, so the table has counted the new rows.
      expect(screen.getByText("2 of 3 rows")).toBeDefined();
      expect(spoken).toEqual(["1 of 2 rows"]);
    },
  );
});
