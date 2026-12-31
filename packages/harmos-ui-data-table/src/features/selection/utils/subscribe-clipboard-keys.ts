import { type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import { readClipboard } from "./clipboard";
import copyText from "./copy-text";
import { type CellSelection } from "./create-cell-selection";
import getCopyText from "./get-copy-text";
import { getFillDown, getFillRight } from "./get-fill-cells";
import runFill from "./run-fill";

/** Copies the selection. Returns false if the browser itself has something to copy. */
function copy(table: Table): boolean {
  // A person can also mark a part of the text of a cell.
  if ((window.getSelection()?.toString() ?? "") !== "") return false;
  const text = getCopyText(table);
  if (text == null) return false;
  void copyText(table, text);
  return true;
}

function fillDown(table: Table): boolean {
  if (table.store.getProps().cellSelection !== true) return false;
  return runFill(table, getFillDown(table));
}

/** Fills to the right. A single cell also takes the selection and the focus with it. */
function fillRight(table: Table, cells: CellSelection): boolean {
  if (table.store.getProps().cellSelection !== true) return false;
  const fill = getFillRight(table);
  const [first = null] = fill;
  if (!runFill(table, fill)) return false;
  if (first != null && fill.length === 1 && isSingle(cells)) {
    const { id, field } = first.to;
    cells.selectOnly({ id, field });
    table.api.setCellFocus(id, field);
  }
  return true;
}

function isSingle(cells: CellSelection) {
  const [fields = null, ...others] = cells.get().values();
  return others.length === 0 && (fields == null || fields.size === 1);
}

/** Copies, pastes and fills with Ctrl and C, V, D and R. */
export default function subscribeClipboardKeys(
  table: Table,
  cells: CellSelection,
  paste: (text: string) => Promise<void>,
): ReadonlyArray<() => void> {
  const { events, store, api } = table;

  function canPaste() {
    if (store.getProps().disableClipboardPaste === true) return false;
    return api.getAllColumns().some(({ editable }) => editable === true);
  }

  async function pasteFromClipboard() {
    const text = await readClipboard();
    if (text != null) await paste(text);
  }

  /** Returns whether the table used the key. */
  function handleKey(key: string): boolean {
    switch (key) {
      case "c":
        return copy(table);
      case "v":
        if (!canPaste()) return false;
        void pasteFromClipboard();
        return true;
      case "d":
        return fillDown(table);
      case "r":
        // Without a cell to fill, the browser loads the page again.
        return fillRight(table, cells);
      default:
        return false;
    }
  }

  return [
    events.subscribe("cellKeyDown", ({ params, event }) => {
      if (event.defaultTablePrevented === true) return;
      if (params.cellMode !== "view" || !isCommand(event)) return;
      if (!handleKey(event.key.toLowerCase())) return;
      event.preventDefault();
      event.defaultTablePrevented = true;
    }),
  ];
}

function isCommand(event: KeyboardEvent & TableDomEvent) {
  if (event.altKey || event.shiftKey) return false;
  return event.ctrlKey || event.metaKey;
}
