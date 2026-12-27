import { type TableDomEvent } from "../../core/create-events";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import getPageStart from "../../core/utils/get-page-start";
import isTitleDrawn from "../../core/utils/is-title-drawn";
import { type FocusApi, type FocusState, type FocusTarget } from "./types";
import createFocusRepair from "./utils/create-focus-repair";
import {
  findCellElement,
  findHeaderElement,
  findRowElement,
} from "./utils/find-element";
import getFocusGrid, { getCellAt } from "./utils/get-focus-grid";
import isSameTarget from "./utils/is-same-target";
import subscribeCallbacks from "./utils/subscribe-callbacks";
import subscribeFocusMoves, {
  type MoveFocus,
} from "./utils/subscribe-focus-moves";

/** Returns the state of a table that does not have the focus. */
export function getFocusInitialState(_input: InitialStateInput): FocusState {
  return { focused: null, hasFocus: false };
}

function scrollTo(table: Table, target: FocusTarget) {
  const { api, selectors } = table;
  const columnIndex = selectors.columns().visibleFields.indexOf(target.field);
  const indexOnPage =
    target.kind === "cell" ? selectors.pageRowIds().indexOf(target.id) : -1;
  api.scrollToIndexes({
    ...(columnIndex === -1 ? null : { columnIndex }),
    // A pinned row and a title are always in view.
    ...(indexOnPage === -1
      ? null
      : { rowIndex: getPageStart(table) + indexOnPage }),
  });
}

/** Creates the focus: the one part of the table that has the Tab key, and the keys that move it. */
export default function createFocus(table: Table): FeaturePart<FocusApi> {
  const { getState, setState, subscribe } = table.store;

  /** Keeps `hasFocus`, so a change of the data never takes the focus from the page. */
  function setFocused(target: FocusTarget | null, event: TableDomEvent | null) {
    if (isSameTarget(getState().focused, target)) return;
    setState({ focused: target });
    table.events.publish("focusChange", target, event);
  }

  const move: MoveFocus = (target, { event, scrolls }) => {
    if (scrolls) scrollTo(table, target);
    table.store.batch(() => {
      setState({ hasFocus: true });
      setFocused(target, event);
    });
  };

  return {
    api: {
      setCellFocus(id, field) {
        const grid = getFocusGrid(table);
        const row = grid.rowIds.indexOf(id);
        const target = getCellAt(table, grid, row, grid.fields.indexOf(field));
        if (target != null) move(target, { event: null, scrolls: true });
      },
      setColumnHeaderFocus(field) {
        const target = { kind: "header", field } as const;
        if (!getFocusGrid(table).fields.includes(field)) return;
        if (!isTitleDrawn(table, target)) return;
        move(target, { event: null, scrolls: true });
      },
      getCellElement: (id, field) => findCellElement(table, id, field),
      getRowElement: (id) => findRowElement(table, id),
      getColumnHeaderElement: (field) => findHeaderElement(table, field),
    },
    selectors: {},
    start() {
      const repair = createFocusRepair(table, (target) =>
        setFocused(target, null),
      );
      const stops = [
        ...subscribeCallbacks(table),
        ...subscribeFocusMoves(table, move),
        subscribe(repair),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
  };
}
