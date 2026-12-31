import { type FocusEvent, type KeyboardEvent } from "react";

import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import { type CellParams, type ColumnState } from "../../../types/column";
import { type EditStartReason, type EditStopReason } from "../types";
import { type StartOptions } from "./create-edit-modes";
import { type EditRequests } from "./create-edit-requests";
import { getDraft } from "./draft-state";
import { getClearedValue, getTypedValue } from "./entered-values";

type TableKeyEvent = KeyboardEvent & TableDomEvent;

/** Returns why a key starts an edit, and the draft that it starts with. Null for another key. */
function getKeyStart(
  column: ColumnState,
  event: TableKeyEvent,
): { reason: EditStartReason; initial?: StartOptions["initial"] } | null {
  const { key, shiftKey, altKey } = event;
  const { field } = column;
  // AltGr reports itself as Ctrl and Alt on Windows, for example for `@`.
  const isCommand =
    (event.ctrlKey || event.metaKey) && !event.getModifierState("AltGraph");
  if (isCommand) return null;
  if (key === "Enter" || key === "F2") {
    return shiftKey || altKey ? null : { reason: "enterKeyDown" };
  }
  if (key === "Backspace" || key === "Delete") {
    const initial = { field, value: getClearedValue(column) };
    return { reason: "deleteKeyDown", initial };
  }
  // The space key scrolls or selects.
  if (key.length !== 1 || key === " ") return null;
  const value = getTypedValue(column, key);
  return value === undefined
    ? { reason: "printableKeyDown" }
    : { reason: "printableKeyDown", initial: { field, value } };
}

/** Moves Tab to the next editor of a row in edit mode. Returns false at the last one. */
function moveInRow(table: Table, params: CellParams, event: TableKeyEvent) {
  const { id } = params;
  const { columns, spans } = table.selectors;
  const fields = columns().visibleFields.filter((field) => {
    // A covered cell shows no editor.
    if (spans().getOrigin(id, field) != null) return false;
    return getDraft(table, id, field) != null;
  });
  const index = fields.indexOf(params.field);
  const next = fields[index + (event.shiftKey ? -1 : 1)];
  if (index === -1 || next === undefined) return false;
  event.preventDefault();
  // The key has done its work, so `tabNavigation` does not move the focus again.
  event.defaultTablePrevented = true;
  table.api.setCellFocus(id, next);
  return true;
}

function createKeyHandler(table: Table, requests: EditRequests) {
  function handleEditKey(params: CellParams, event: TableKeyEvent) {
    const unit = requests.getUnit(params);
    const stop = (
      reason: EditStopReason,
      options?: Parameters<EditRequests["stop"]>[3],
    ) => requests.stop(unit, reason, event, options);

    if (event.key === "Escape") {
      stop("escapeKeyDown", { ignoreModifications: true });
    } else if (event.key === "Enter") {
      // Shift with Enter is a new line in a long text.
      if (event.shiftKey && params.colDef.type === "longText") return;
      event.preventDefault();
      stop("enterKeyDown", { movesDown: true });
    } else if (event.key === "Tab") {
      if (requests.isRowMode() && moveInRow(table, params, event)) return;
      stop(event.shiftKey ? "shiftTabKeyDown" : "tabKeyDown");
    }
  }

  return (params: CellParams, event: TableKeyEvent) => {
    if (event.defaultTablePrevented === true) return;
    // Enter and Escape also end a composition, for example of Japanese text.
    if (event.nativeEvent.isComposing) return;
    if (params.cellMode === "edit") {
      handleEditKey(params, event);
      return;
    }
    const start = getKeyStart(params.colDef, event);
    if (start == null || !table.api.isCellEditable(params.id, params.field)) {
      return;
    }
    // The draft already has the character, so the new editor must not get it again.
    event.preventDefault();
    const { reason, initial } = start;
    requests.start(params, reason, event, {
      fieldToFocus: params.field,
      ...(initial == null ? null : { initial }),
    });
  };
}

/** Whether the focus is still inside of an element after a blur. */
function keepsFocus(element: Element | null, { relatedTarget }: FocusEvent) {
  if (element == null) return false;
  // If the whole window loses the focus, the active element stays the same.
  if (element.contains(document.activeElement)) return true;
  return relatedTarget instanceof Node && element.contains(relatedTarget);
}

/** Starts and stops edits with the keyboard, the pointer and the focus. Returns the clean-ups. */
export default function subscribeEditEvents(
  table: Table,
  requests: EditRequests,
): ReadonlyArray<() => void> {
  const { events, api } = table;
  const handleKey = createKeyHandler(table, requests);
  return [
    events.subscribe("cellKeyDown", ({ params, event }) =>
      handleKey(params, event),
    ),
    events.subscribe("cellDoubleClick", ({ params, event }) => {
      if (event.defaultTablePrevented === true) return;
      const { id, field, cellMode } = params;
      if (cellMode === "edit" || !api.isCellEditable(id, field)) return;
      const options = { fieldToFocus: field };
      requests.start(params, "cellDoubleClick", event, options);
    }),
    events.subscribe("cellBlur", ({ params, event }) => {
      if (event.defaultTablePrevented === true) return;
      if (keepsFocus(event.currentTarget, event)) return;
      const isRowMode = requests.isRowMode();
      if (isRowMode && keepsFocus(api.getRowElement(params.id), event)) return;
      const reason = isRowMode ? "rowFocusOut" : "cellFocusOut";
      requests.stop(requests.getUnit(params), reason, event);
    }),
  ];
}
