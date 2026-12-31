import { type MouseEvent, type PointerEvent } from "react";

import { type TableDomEvent } from "../../core/create-events";
import { type Table } from "../../core/table";
import { type CellCoordinates } from "../../features/selection/types";
import { getSessionStore } from "./formula-session";
import getFormulaTargets from "./get-formula-targets";
import isPickable from "./is-pickable";
import { getPickPlace, type PickPlace, printPicked } from "./picked-text";

type PickEvent = (MouseEvent | PointerEvent) & TableDomEvent;

/** What the pointer that is down does with the formula. */
interface PressedPointer {
  /** The first cell of a range. Null for a finger, which only picks with a click. */
  from: CellCoordinates | null;
}

/** Writes the cells that a person points at into the formula with the focus. */
function createPicker(table: Table) {
  const { getState, setState } = getSessionStore(table);

  function findPlace(cell: CellCoordinates): PickPlace | null {
    const { session, picked } = getState();
    if (table.store.getProps().formulaReferencePicking !== true) return null;
    if (session == null || !isPickable(table, session.cell, cell)) return null;
    return getPickPlace(table, session, picked);
  }

  function write(
    place: { start: number; end: number },
    from: CellCoordinates,
    to: CellCoordinates,
    prefix = "",
  ) {
    const { session } = getState();
    if (session == null) return;
    const reference = printPicked(table, session.cell, from, to);
    const before = session.text.slice(0, place.start) + prefix;
    const text = before + reference + session.text.slice(place.end);
    const end = before.length + reference.length;
    session.replaceText(text, end);
    setState({ picked: { start: before.length, end, text } });
  }

  /** Returns the first cell of the reference that Shift makes longer. */
  function findRangeStart({ start, end }: PickPlace): CellCoordinates | null {
    const { session } = getState();
    if (session == null) return null;
    const target = getFormulaTargets(table, session.text, session.cell).find(
      (item) => item.start === start && item.end === end,
    );
    const [id] = target?.area.ids ?? [];
    const [field] = target?.area.fields ?? [];
    return id === undefined || field === undefined ? null : { id, field };
  }

  return {
    findPlace,
    write,
    /** Writes a click. Returns the cell where a range would start. */
    pick(place: PickPlace, cell: CellCoordinates, event: PickEvent) {
      const canExtend = !place.isNew && place.isInCall;
      if (canExtend && event.shiftKey) {
        const from = findRangeStart(place) ?? cell;
        write(place, from, cell);
        return from;
      }
      if (canExtend && (event.ctrlKey || event.metaKey)) {
        write({ start: place.end, end: place.end }, cell, cell, ",");
        return cell;
      }
      write(place, cell, cell);
      return cell;
    },
  };
}

/** Returns what a press, a drag and a click on a cell do while a formula has the focus. */
function createPickHandlers(table: Table) {
  const { getState } = getSessionStore(table);
  const picker = createPicker(table);
  let pressed: PressedPointer | null = null;

  return {
    /** A press outside of the cells also ends the last one. */
    forget() {
      pressed = null;
    },
    /** The focus moves with `mousedown`, and the formula has to keep it. */
    keepFocus(event: globalThis.MouseEvent) {
      if (pressed != null) event.preventDefault();
    },
    press(cell: CellCoordinates, event: PointerEvent & TableDomEvent) {
      if (event.button !== 0 || event.altKey) return;
      const place = picker.findPlace(cell);
      if (place == null) return;
      event.defaultTablePrevented = true;
      // A finger can also start to scroll, so there only the click counts.
      const isTouch = event.pointerType === "touch";
      pressed = { from: isTouch ? null : picker.pick(place, cell, event) };
    },
    drag(cell: CellCoordinates, event: PointerEvent & TableDomEvent) {
      const from = pressed?.from ?? null;
      if (from == null || (event.buttons & 1) !== 1) return;
      event.defaultTablePrevented = true;
      const place = picker.findPlace(cell);
      if (place?.isInCall === true) picker.write(place, from, cell);
    },
    click(cell: CellCoordinates, event: MouseEvent & TableDomEvent) {
      if (pressed == null) return;
      event.defaultTablePrevented = true;
      const place = pressed.from == null ? picker.findPlace(cell) : null;
      if (place != null) picker.pick(place, cell, event);
      pressed = null;
    },
    doubleClick(event: TableDomEvent) {
      // Both clicks have written a reference, so they must not open another editor.
      if (getState().picked != null) event.defaultTablePrevented = true;
    },
  };
}

/**
 * Lets a click on a cell write its reference into the open formula, with `formulaReferencePicking`.
 * A drag writes a range. It runs before the features, so the edit and the selection stay.
 */
export default function subscribeReferencePicking(table: Table): () => void {
  const { subscribe } = table.events;
  const { viewport } = table.elements;
  const handlers = createPickHandlers(table);
  const toCell = ({ id, field }: CellCoordinates) => ({ id, field });
  // The capture phase runs before the press on a cell.
  viewport?.addEventListener("pointerdown", handlers.forget, true);
  viewport?.addEventListener("mousedown", handlers.keepFocus);

  const first = { isFirst: true };
  const stops = [
    subscribe(
      "cellPointerDown",
      ({ params, event }) => handlers.press(toCell(params), event),
      first,
    ),
    subscribe(
      "cellPointerEnter",
      ({ params, event }) => handlers.drag(toCell(params), event),
      first,
    ),
    subscribe(
      "cellClick",
      ({ params, event }) => handlers.click(toCell(params), event),
      first,
    ),
    subscribe(
      "cellDoubleClick",
      ({ event }) => handlers.doubleClick(event),
      first,
    ),
  ];
  return () => {
    viewport?.removeEventListener("pointerdown", handlers.forget, true);
    viewport?.removeEventListener("mousedown", handlers.keepFocus);
    for (const stop of stops) stop();
  };
}
