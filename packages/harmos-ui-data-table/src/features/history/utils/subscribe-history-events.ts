import { type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type ClipboardPasteEnd } from "../../selection/types";
import createChangeStep from "./create-change-step";
import { type HistoryStacks } from "./create-stacks";
import getRowChange, { type RowChange } from "./get-row-change";

/** The events after which a step can point to a cell that changed or went away. */
const VALIDATION_EVENTS = [
  "columnsChange",
  "rowsSet",
  "sortModelChange",
  "filterModelChange",
  "rowGroupingModelChange",
  "paginationModelChange",
] as const;

const NO_ROWS: ReadonlyMap<RowId, object> = new Map();

function getDirection(event: KeyboardEvent): "undo" | "redo" | null {
  if (event.altKey || !(event.ctrlKey || event.metaKey)) return null;
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  return key === "y" && !event.shiftKey ? "redo" : null;
}

/** Records the edits and the pastes. A paste is one step, also if it saves many rows. */
function subscribeChanges(table: Table, stacks: HistoryStacks) {
  const { events, store } = table;

  function getPasteStep({ oldRows, newRows, createdRows }: ClipboardPasteEnd) {
    if (store.getProps().dataSource != null) return null;
    const changes: Array<RowChange> = [];
    for (const [id, newRow] of newRows) {
      const oldRow = oldRows.get(id);
      if (oldRow == null) continue;
      const change = getRowChange(table, id, oldRow, newRow);
      if (change != null) changes.push(change);
    }
    if (changes.length === 0 && createdRows.size === 0) return null;
    return createChangeStep(table, stacks, changes, createdRows);
  }

  return [
    events.subscribe("rowUpdateSaved", ({ id, oldRow, newRow }) => {
      const { dataSource } = store.getProps();
      // Without `updateRow`, the server would not know about an undo.
      if (dataSource != null && dataSource.updateRow == null) return;
      const change = getRowChange(table, id, oldRow, newRow);
      if (change == null) return;
      const step = createChangeStep(table, stacks, [change], NO_ROWS);
      stacks.addSaved(step, id, newRow);
    }),
    events.subscribe("clipboardPasteStart", stacks.startPaste),
    events.subscribe("clipboardPasteEnd", (end) =>
      stacks.endPaste(end.newRows, getPasteStep(end)),
    ),
    ...VALIDATION_EVENTS.map((eventName) =>
      events.subscribe(eventName, () => {
        // The data source also stores a saved row first, and its step comes right after it.
        if (store.getProps().dataSource == null) stacks.validate();
        else setTimeout(stacks.validate);
      }),
    ),
  ];
}

/** Connects the history with the changes of a person and with its keys. Returns the clean-ups. */
export default function subscribeHistoryEvents(
  table: Table,
  stacks: HistoryStacks,
): ReadonlyArray<() => void> {
  const { events } = table;

  function handleKey(event: KeyboardEvent & TableDomEvent) {
    if (event.defaultTablePrevented === true || stacks.getSize() <= 0) return;
    const direction = getDirection(event);
    if (direction == null) return;
    event.preventDefault();
    void table.api.history[direction]();
  }

  return [
    ...subscribeChanges(table, stacks),
    events.subscribe("cellKeyDown", ({ params, event }) => {
      // An editor has its own undo for the text.
      if (params.cellMode === "view") handleKey(event);
    }),
    events.subscribe("headerKeyDown", ({ event }) => handleKey(event)),
  ];
}
