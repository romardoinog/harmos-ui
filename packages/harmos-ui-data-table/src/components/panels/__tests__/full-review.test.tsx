import { createRef } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type FilterModel } from "../../../features/filtering/types";
import { DataTable } from "../../../index";
import { HEADER_LABELS } from "../../../labels/header";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { DROP_KEY_ATTRIBUTE } from "../use-drag-move";

// The code of the pivot panel needs this module of another package, so the panel does not load. No
// other part of the table that these tests draw uses it.
vi.mock("@romardoinog/harmos-ui/Switch", () => {
  throw new Error("No network.");
});

interface Person {
  id: number;
  name: string;
  age: number;
  city: string;
}

const PEOPLE: ReadonlyArray<Person> = [
  { id: 1, name: "Alice", age: 30, city: "Bern" },
  { id: 2, name: "Bob", age: 40, city: "Rome" },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Person>> = [
  { field: "name", headerName: "Name" },
  { field: "age", headerName: "Age", type: "number" },
  { field: "city", headerName: "City" },
];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderTable(props: Partial<DataTableProps<Person>> = {}) {
  const apiRef = createRef<DataTableApi<Person>>();
  const user = userEvent.setup();
  const build = (next: Partial<DataTableProps<Person>>) => (
    <DataTable<Person>
      label="People"
      rows={PEOPLE}
      columns={COLUMNS}
      showToolbar
      apiRef={apiRef}
      {...next}
    />
  );
  const view = render(build(props));
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  const update = (next: Partial<DataTableProps<Person>>) =>
    view.rerender(build({ ...props, ...next }));
  return { api, user, update };
}

function getLiveRegion() {
  const region = document.querySelector('[aria-live="polite"]');
  if (region == null) throw new Error("no polite live region");
  return region;
}

/** Collects each text that a screen reader gets, also one that another text replaces at once. */
function recordSpeech(): ReadonlyArray<string> {
  const texts: Array<string> = [];
  const observer = new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) texts.push(node.textContent ?? "");
    }
  });
  observer.observe(getLiveRegion(), { childList: true });
  return texts;
}

describe("a panel whose code does not load", () => {
  it("closes its button and says that it could not open", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { user } = renderTable();
    const button = screen.getByRole("button", { name: PANELS_LABELS.pivot });

    await user.click(button);

    await waitFor(() =>
      expect(getLiveRegion().textContent).toBe(PANELS_LABELS.openFailed),
    );
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(log).toHaveBeenCalled();
  });
});

const DEBOUNCE_MS = 20;

const toModel = (value: string): FilterModel => ({
  items: [{ id: 1, field: "name", operator: "contains", value }],
});

/**
 * Opens the filter panel of an app that controls the model. The app answers each change after
 * `answerMs`, or never with null.
 */
async function renderControlledFilter(answerMs: number | null) {
  const { update } = renderTable({
    filterModel: toModel(""),
    onFilterModelChange(model) {
      if (answerMs == null) return;
      setTimeout(() => show(model), answerMs);
    },
    filterDebounceMs: DEBOUNCE_MS,
    initialState: { openPanel: "filters" },
  });
  // An update replaces only the model, and keeps the other props.
  function show(filterModel: FilterModel) {
    update({ filterModel });
  }
  const getField = () =>
    screen.getByRole<HTMLInputElement>("textbox", {
      name: PANELS_LABELS.filterValue,
    });
  // The panel loads its code at the first use, which needs the real clock.
  await screen.findByRole("textbox", { name: PANELS_LABELS.filterValue });
  vi.useFakeTimers();
  act(() => getField().focus());
  /** Adds each key to what the field shows, like a browser. */
  const type = (keys: string) => {
    for (const key of keys) {
      const field = getField();
      fireEvent.change(field, { target: { value: field.value + key } });
    }
  };
  const wait = (milliseconds: number) =>
    act(() => {
      vi.advanceTimersByTime(milliseconds);
    });
  return { getField, show, type, wait };
}

describe("the text of a rule in the filter panel of an app that controls the model", () => {
  it("keeps each key while the app answers after 80 ms", async () => {
    const { getField, type, wait } = await renderControlledFilter(80);

    type("al");
    wait(50);
    expect(getField().value).toBe("al");
    type("i");
    expect(getField().value).toBe("ali");

    // The answer with "al" arrives here, 100 ms after the first keys.
    wait(50);
    expect(getField().value).toBe("ali");
    wait(200);
    expect(getField().value).toBe("ali");
  });

  it("stays until the field loses the focus if the app never answers", async () => {
    const { getField, type, wait } = await renderControlledFilter(null);

    type("al");
    wait(200);
    expect(getField().value).toBe("al");

    fireEvent.blur(getField());

    expect(getField().value).toBe("");
  });

  it("gives way to a new model from outside", async () => {
    const { getField, show, type, wait } = await renderControlledFilter(null);
    type("al");
    wait(200);
    expect(getField().value).toBe("al");

    act(() => show(toModel("bob")));
    wait(200);

    expect(getField().value).toBe("bob");
  });
});

describe("Escape in an open dropdown while an input method composes", () => {
  it("keeps the panel and the text of its search", async () => {
    const { api, user } = renderTable({
      initialState: { openPanel: "columns" },
    });
    const field = await screen.findByRole<HTMLInputElement>("searchbox", {
      name: PANELS_LABELS.searchColumns,
    });
    await user.type(field, "na");

    fireEvent.keyDown(field, { key: "Escape", isComposing: true });

    expect(field.value).toBe("na");
    expect(api().getState().openPanel).toBe("columns");
  });

  it("keeps the panel with an empty search", async () => {
    const { api } = renderTable({ initialState: { openPanel: "columns" } });
    const field = await screen.findByRole("searchbox", {
      name: PANELS_LABELS.searchColumns,
    });

    fireEvent.keyDown(field, { key: "Escape", isComposing: true });

    expect(api().getState().openPanel).toBe("columns");
  });

  it("keeps the panel and the text of a filter rule", async () => {
    const { api, user } = renderTable({
      initialState: { openPanel: "filters" },
    });
    const field = await screen.findByRole<HTMLInputElement>("textbox", {
      name: PANELS_LABELS.filterValue,
    });
    await user.type(field, "al");

    fireEvent.keyDown(field, { key: "Escape", isComposing: true });

    expect(field.value).toBe("al");
    expect(api().getState().openPanel).toBe("filters");
  });
});

describe("a move with Alt and an arrow key in the columns panel", () => {
  it.each<[string, Partial<DataTableProps<Person>>]>([
    ["a table", { layout: "table" }],
    ["cards", { layout: "cards" }],
    [
      "the list view",
      {
        listView: true,
        listViewColumn: {
          field: "summary",
          renderCell: ({ row }) => <span>{row.name}</span>,
        },
      },
    ],
  ])(
    "says one place that leaves out the checkboxes in %s",
    async (_case, props) => {
      const { api, user } = renderTable({
        checkboxSelection: true,
        initialState: { openPanel: "columns" },
        ...props,
      });
      const handle = await screen.findByRole("button", {
        name: PANELS_LABELS.movePanelColumn("Name"),
      });
      act(() => handle.focus());
      const spoken = recordSpeech();

      await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

      const titles = api()
        .getVisibleColumns()
        .filter(({ isAutoGenerated }) => !isAutoGenerated)
        .map(({ headerName }) => headerName);
      expect(titles).toEqual(["Age", "Name", "City"]);
      expect(spoken).toEqual([HEADER_LABELS.columnMoved("Name", 2, 3)]);
    },
  );
});

const ENTRY_HEIGHT = 40;

/** jsdom has no layout, so this puts the entries of the columns panel below each other. */
function stubEntryPlaces() {
  const listEntries = () => [
    ...document.querySelectorAll(`[${DROP_KEY_ATTRIBUTE}]`),
  ];
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const index = listEntries().indexOf(this);
      if (index === -1) return new DOMRect(0, 0, 0, 0);
      return new DOMRect(0, index * ENTRY_HEIGHT, 200, ENTRY_HEIGHT);
    },
  );
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: (_x: number, y: number) =>
      listEntries()[Math.floor(y / ENTRY_HEIGHT)] ?? null,
  });
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    value: () => {},
  });
}

describe("the drag of an entry in the columns panel", () => {
  afterEach(() => {
    Reflect.deleteProperty(document, "elementFromPoint");
    Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
  });

  /** The lower half of an entry, where a drop lands after it. */
  const below = (index: number) => ({
    pointerId: 1,
    isPrimary: true,
    clientX: 10,
    clientY: index * ENTRY_HEIGHT + 30,
  });

  async function renderEntries() {
    const { api } = renderTable({ initialState: { openPanel: "columns" } });
    const handle = await screen.findByRole("button", {
      name: PANELS_LABELS.movePanelColumn("Name"),
    });
    stubEntryPlaces();
    const titles = () =>
      api()
        .getVisibleColumns()
        .map(({ headerName }) => headerName);
    return { handle, titles };
  }

  it("lands where the pointer lifts, also without a last movement there", async () => {
    const { handle, titles } = await renderEntries();

    fireEvent.pointerDown(handle, { ...below(0), button: 0, buttons: 1 });
    fireEvent.pointerMove(handle, { ...below(1), buttons: 1 });
    fireEvent.pointerUp(handle, { ...below(2), button: 0 });

    expect(titles()).toEqual(["Age", "City", "Name"]);
  });

  it("moves nothing after a press and a release without a movement", async () => {
    const { handle, titles } = await renderEntries();

    // The wheel can bring another entry under a pointer that rests.
    fireEvent.pointerDown(handle, { ...below(2), button: 0, buttons: 1 });
    fireEvent.pointerUp(handle, { ...below(2), button: 0 });

    expect(titles()).toEqual(["Name", "Age", "City"]);
  });
});
