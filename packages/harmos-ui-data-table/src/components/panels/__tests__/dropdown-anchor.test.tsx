import {
  createRef,
  type ReactNode,
  type Ref,
  useImperativeHandle,
  useState,
} from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable, FilterPanelTrigger, Toolbar } from "../../../index";
import { PANELS_LABELS } from "../../../labels/panels";
import { type DataTableApi } from "../../../types/api";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";

type Item = { id: number; name: string; price: number; qty: number };

const ITEMS: ReadonlyArray<Item> = [
  { id: 1, name: "Apple", price: 10, qty: 3 },
  { id: 2, name: "Pear", price: 7, qty: 5 },
];

const COLUMNS: ReadonlyArray<DataTableColumn<Item>> = [
  { field: "name", headerName: "Name" },
  { field: "price", headerName: "Price", type: "number" },
  { field: "qty", headerName: "Qty", type: "number" },
];

const FILTERS_BUTTON = new RegExp(`^${PANELS_LABELS.filters}`);

/** The text of the button that the app of these tests draws. */
const APP_BUTTON = "Open from the app";

/** A rectangle of the page, which is 768 high in jsdom. */
function rect(top: number, bottom: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    bottom,
    left: 0,
    right: 100,
    width: 100,
    height: bottom - top,
    toJSON: () => ({}),
  };
}

const ZERO: DOMRect = {
  x: 0,
  y: 0,
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  width: 0,
  height: 0,
  toJSON: () => ({}),
};

const IN_VIEW = rect(100, 140);
const ABOVE = rect(-500, -460);
const BELOW = rect(900, 940);

const OUT_OF_VIEW = [
  { where: "above the page", place: ABOVE },
  { where: "below the page", place: BELOW },
];

const PARTLY_IN_VIEW = [
  { where: "inside of the page", place: IN_VIEW },
  { where: "cut by the top of the page", place: rect(-20, 20) },
  { where: "cut by the bottom of the page", place: rect(748, 788) },
];

/** jsdom has no `scrollIntoView`. */
const scrollIntoView = vi.fn<Element["scrollIntoView"]>();

beforeEach(() => {
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    writable: true,
    value: scrollIntoView,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  scrollIntoView.mockReset();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

/** jsdom has no layout. An element in the page gets its chosen rectangle, every other one none. */
function layOut(places: ReadonlyArray<readonly [Element, DOMRect]>) {
  const rects = new Map(places);
  return vi
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: Element) {
      return (this.isConnected ? rects.get(this) : undefined) ?? ZERO;
    });
}

function renderTable(
  props: Partial<DataTableProps<Item>> = {},
  around: ReactNode = null,
  isStrict = false,
) {
  const user = userEvent.setup();
  const apiRef = createRef<DataTableApi<Item>>();
  render(
    <>
      {around}
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        showToolbar
        apiRef={apiRef}
        {...props}
      />
    </>,
    { reactStrictMode: isStrict },
  );
  const api = () => {
    if (apiRef.current == null) throw new Error("no api");
    return apiRef.current;
  };
  return { api, user };
}

interface AppButtonHandle {
  leave: () => void;
}

/** A button of the app that can leave the page, at once with its click or later. */
function AppButton({
  onClick,
  leavesAtOnce,
  ref,
}: {
  onClick: () => void;
  leavesAtOnce: boolean;
  ref: Ref<AppButtonHandle>;
}) {
  const [isThere, setIsThere] = useState(true);
  useImperativeHandle(ref, () => ({ leave: () => setIsThere(false) }), []);
  if (!isThere) return null;
  return (
    <button
      type="button"
      onClick={() => {
        onClick();
        if (leavesAtOnce) setIsThere(false);
      }}
    >
      {APP_BUTTON}
    </button>
  );
}

function renderWithAppButton({
  showToolbar,
  open = (api) => api.showPanel("filters"),
  leavesAtOnce = false,
  isStrict = false,
}: {
  showToolbar: boolean;
  open?: (api: DataTableApi<Item>) => void;
  leavesAtOnce?: boolean;
  isStrict?: boolean;
}) {
  const handle = createRef<AppButtonHandle>();
  const table = renderTable(
    { showToolbar },
    <AppButton
      ref={handle}
      leavesAtOnce={leavesAtOnce}
      onClick={() => open(table.api())}
    />,
    isStrict,
  );
  const leave = () =>
    act(() => {
      if (handle.current == null) throw new Error("no app button");
      handle.current.leave();
    });
  return { ...table, leave };
}

const queryDialog = (name: string) => screen.queryByRole("dialog", { name });

const findDialog = (name: string) => screen.findByRole("dialog", { name });

const button = (name: string | RegExp) => screen.getByRole("button", { name });

const queryAppButton = () => screen.queryByRole("button", { name: APP_BUTTON });

/** Gives a part that would close, open or move the time to do so. */
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

/** The hidden box in the table that a dropdown without a lasting button stands at. */
function getPanelPlace() {
  const place = document.querySelector<HTMLElement>("[data-panel-place]");
  if (place === null) throw new Error("no [data-panel-place]");
  return place;
}

/** A dropdown measures the element that it stands at again after a resize of the window. */
async function expectStandsAt(
  measure: ReturnType<typeof layOut>,
  anchor: Element,
  others: ReadonlyArray<Element>,
) {
  await settle();
  measure.mockClear();
  fireEvent(window, new Event("resize"));
  await waitFor(() => expect(measure.mock.contexts).toContain(anchor));
  for (const other of others) {
    expect(measure.mock.contexts).not.toContain(other);
  }
}

/** The toolbar button was the only element that the page scrolled to. */
function expectScrolledTo(element: Element) {
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  expect(scrollIntoView.mock.contexts[0]).toBe(element);
}

describe("panel dropdown with a button of the app and a toolbar", () => {
  it.each(
    OUT_OF_VIEW.flatMap((out) =>
      [
        {
          call: "showPanel",
          open: (api: DataTableApi<Item>) => api.showPanel("filters"),
        },
        {
          call: "showFilterPanel",
          open: (api: DataTableApi<Item>) => api.showFilterPanel(),
        },
      ].map((way) => ({ ...out, ...way })),
    ),
  )(
    "stands at the app button that calls $call while the toolbar button is $where, and scrolls nothing",
    async ({ place, open }) => {
      const { user } = renderWithAppButton({ showToolbar: true, open });
      const trigger = button(FILTERS_BUTTON);
      const appButton = button(APP_BUTTON);
      const measure = layOut([
        [trigger, place],
        [appButton, IN_VIEW],
      ]);

      await user.click(appButton);
      await findDialog(PANELS_LABELS.filters);

      await expectStandsAt(measure, appButton, [trigger]);
      expect(scrollIntoView).not.toHaveBeenCalled();
    },
  );

  it.each(PARTLY_IN_VIEW)(
    "stands at the toolbar button that is $where, not at the clicked app button",
    async ({ place }) => {
      const { user } = renderWithAppButton({ showToolbar: true });
      const trigger = button(FILTERS_BUTTON);
      const appButton = button(APP_BUTTON);
      const measure = layOut([
        [trigger, place],
        [appButton, IN_VIEW],
      ]);

      await user.click(appButton);
      await findDialog(PANELS_LABELS.filters);

      await expectStandsAt(measure, trigger, [appButton]);
      expect(scrollIntoView).not.toHaveBeenCalled();
    },
  );

  it("moves to the toolbar button and scrolls it into view after the app button leaves the page", async () => {
    const { user, leave } = renderWithAppButton({ showToolbar: true });
    const trigger = button(FILTERS_BUTTON);
    const appButton = button(APP_BUTTON);
    const measure = layOut([
      [trigger, ABOVE],
      [appButton, IN_VIEW],
    ]);
    await user.click(appButton);
    const dialog = await findDialog(PANELS_LABELS.filters);
    await expectStandsAt(measure, appButton, [trigger]);
    expect(scrollIntoView).not.toHaveBeenCalled();

    leave();

    await waitFor(() =>
      expect(scrollIntoView.mock.contexts).toContain(trigger),
    );
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    await expectStandsAt(measure, trigger, []);
    expect(queryDialog(PANELS_LABELS.filters)).toBe(dialog);
  });
});

describe("panel dropdown that the api opens without a click", () => {
  it.each(OUT_OF_VIEW)(
    "scrolls the toolbar button that is $where into view once and stands at it",
    async ({ place }) => {
      const { api } = renderTable();
      const trigger = button(PANELS_LABELS.columns);
      const measure = layOut([[trigger, place]]);

      act(() => api().showPanel("columns"));
      await findDialog(PANELS_LABELS.columns);

      await expectStandsAt(measure, trigger, []);
      expectScrolledTo(trigger);
    },
  );

  it.each(PARTLY_IN_VIEW)(
    "does not scroll to a toolbar button that is $where",
    async ({ place }) => {
      const { api } = renderTable();
      const trigger = button(PANELS_LABELS.columns);
      const measure = layOut([[trigger, place]]);

      act(() => api().showPanel("columns"));
      await findDialog(PANELS_LABELS.columns);

      await expectStandsAt(measure, trigger, []);
      expect(scrollIntoView).not.toHaveBeenCalled();
    },
  );

  it.each(OUT_OF_VIEW)(
    "scrolls its own place that is $where into view without a toolbar",
    async ({ place }) => {
      const { api } = renderTable({ showToolbar: false });
      const panelPlace = getPanelPlace();
      const measure = layOut([[panelPlace, place]]);

      act(() => api().showPanel("columns"));
      await findDialog(PANELS_LABELS.columns);

      await expectStandsAt(measure, panelPlace, []);
      expectScrolledTo(panelPlace);
    },
  );

  it("does not scroll to its own place that is in view without a toolbar", async () => {
    const { api } = renderTable({ showToolbar: false });
    const panelPlace = getPanelPlace();
    const measure = layOut([[panelPlace, IN_VIEW]]);

    act(() => api().showPanel("columns"));
    await findDialog(PANELS_LABELS.columns);

    await expectStandsAt(measure, panelPlace, []);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("panel dropdown of the initial state out of view", () => {
  it.each([
    { table: "with a toolbar", showToolbar: true, isStrict: false },
    { table: "without a toolbar", showToolbar: false, isStrict: false },
    {
      table: "with a toolbar in StrictMode",
      showToolbar: true,
      isStrict: true,
    },
    {
      table: "without a toolbar in StrictMode",
      showToolbar: false,
      isStrict: true,
    },
  ])(
    "does not scroll the page to a table $table",
    async ({ showToolbar, isStrict }) => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        ABOVE,
      );

      renderTable(
        { showToolbar, initialState: { openPanel: "columns" } },
        null,
        isStrict,
      );
      await findDialog(PANELS_LABELS.columns);
      await settle();

      expect(scrollIntoView).not.toHaveBeenCalled();
    },
  );

  it("does not scroll the page for a panel that waited for the columns", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(ABOVE);
    const draw = (columns: ReadonlyArray<DataTableColumn<Item>>) => (
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={columns}
        showToolbar
        initialState={{ openPanel: "columns" }}
      />
    );
    const { rerender } = render(draw([]));
    await settle();
    expect(queryDialog(PANELS_LABELS.columns)).toBeNull();

    rerender(draw(COLUMNS));
    await findDialog(PANELS_LABELS.columns);
    await settle();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("panel dropdown of an app button that leaves the page", () => {
  it("stands at its own place if the button leaves with its own click", async () => {
    const { api, user } = renderWithAppButton({
      showToolbar: false,
      leavesAtOnce: true,
    });
    const panelPlace = getPanelPlace();
    const appButton = button(APP_BUTTON);
    const measure = layOut([
      [panelPlace, IN_VIEW],
      [appButton, IN_VIEW],
    ]);

    await user.click(appButton);
    const dialog = await findDialog(PANELS_LABELS.filters);
    expect(queryAppButton()).toBeNull();

    await expectStandsAt(measure, panelPlace, [appButton]);
    expect(queryDialog(PANELS_LABELS.filters)).toBe(dialog);
    expect(api().getState().openPanel).toBe("filters");
  });

  it.each([
    { mode: "", isStrict: false },
    { mode: " in StrictMode", isStrict: true },
  ])(
    "stays open and moves to its own place if the button leaves later$mode",
    async ({ isStrict }) => {
      const { api, user, leave } = renderWithAppButton({
        showToolbar: false,
        isStrict,
      });
      const panelPlace = getPanelPlace();
      const appButton = button(APP_BUTTON);
      const measure = layOut([
        [panelPlace, IN_VIEW],
        [appButton, IN_VIEW],
      ]);
      await user.click(appButton);
      const dialog = await findDialog(PANELS_LABELS.filters);
      await expectStandsAt(measure, appButton, [panelPlace]);

      measure.mockClear();
      leave();

      await waitFor(() => expect(measure.mock.contexts).toContain(panelPlace));
      await expectStandsAt(measure, panelPlace, [appButton]);
      expect(queryDialog(PANELS_LABELS.filters)).toBe(dialog);
      expect(api().getState().openPanel).toBe("filters");
    },
  );

  it("moves to its own place, not to a button inside of the dropdown that was clicked before", async () => {
    const { user, leave } = renderWithAppButton({ showToolbar: false });
    const panelPlace = getPanelPlace();
    const appButton = button(APP_BUTTON);
    const measure = layOut([
      [panelPlace, IN_VIEW],
      [appButton, IN_VIEW],
    ]);
    await user.click(appButton);
    const dialog = await findDialog(PANELS_LABELS.filters);
    const inside = within(dialog).getByRole("button", {
      name: PANELS_LABELS.addFilter,
    });
    expect(inside.tagName).toBe("BUTTON");
    await user.click(inside);
    await settle();

    measure.mockClear();
    leave();

    await waitFor(() => expect(measure.mock.contexts).toContain(panelPlace));
    await expectStandsAt(measure, panelPlace, [appButton, inside, dialog]);
    expect(queryDialog(PANELS_LABELS.filters)).toBe(dialog);
  });
});

/** A toolbar of the app as a new component, as an app makes it that writes the slot in its render. */
function makeToolbar() {
  return function AppToolbar() {
    return (
      <Toolbar>
        <FilterPanelTrigger />
      </Toolbar>
    );
  };
}

describe("panel dropdown of a toolbar that the app replaces", () => {
  it("stands at the new toolbar button and does not scroll to it", async () => {
    const user = userEvent.setup();
    const draw = () => (
      <DataTable
        label="Items"
        rows={ITEMS}
        columns={COLUMNS}
        showToolbar
        slots={{ toolbar: makeToolbar() }}
      />
    );
    const { rerender } = render(draw());
    const getTrigger = () =>
      within(screen.getByRole("toolbar")).getByRole("button", {
        name: FILTERS_BUTTON,
      });
    const trigger = getTrigger();
    let place = IN_VIEW;
    const measure = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: Element) {
        return this.isConnected && this.matches('[role="toolbar"] button')
          ? place
          : ZERO;
      });
    await user.click(trigger);
    const dialog = await findDialog(PANELS_LABELS.filters);
    await expectStandsAt(measure, trigger, []);

    place = ABOVE;
    rerender(draw());
    const newTrigger = getTrigger();
    expect(newTrigger).not.toBe(trigger);
    expect(trigger.isConnected).toBe(false);

    await expectStandsAt(measure, newTrigger, [trigger]);
    expect(queryDialog(PANELS_LABELS.filters)).toBe(dialog);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
