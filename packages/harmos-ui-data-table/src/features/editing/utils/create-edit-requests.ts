import { type TableDomEvent } from "../../../core/create-events";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type EditStartReason, type EditStopReason } from "../types";
import { type EditModes, type StartOptions } from "./create-edit-modes";
import { type StopOptions } from "./create-unit-closer";
import { type EditUnit } from "./mode-models";

interface CellAddress {
  id: RowId;
  field: string;
}

/** Tells the app that an edit starts or stops, and then does it unless the app prevents it. */
export interface EditRequests {
  isRowMode: () => boolean;
  /** Returns the cell, or its row in row mode. */
  getUnit: (cell: CellAddress) => EditUnit;
  /** Whether the cell, or its row in row mode, waits for its save. */
  isClosing: (cell: CellAddress) => boolean;
  start: (
    cell: CellAddress,
    reason: EditStartReason,
    event: TableDomEvent | null,
    options?: StartOptions,
  ) => void;
  stop: (
    unit: EditUnit,
    reason: EditStopReason,
    event: TableDomEvent | null,
    options?: StopOptions,
  ) => void;
}

/** Runs the callback and the event of a start. Returns false if the app prevents it. */
function reportStart(
  table: Table,
  { id, field }: EditUnit,
  reason: EditStartReason,
  event: TableDomEvent | null,
) {
  const { api, events, store } = table;
  if (field == null) {
    const row = api.getRow(id);
    if (row == null) return false;
    const params = { id, row, reason };
    store.getProps().onRowEditStart?.(params, event);
    events.publish("rowEditStart", params, event);
  } else {
    const cell = api.getCellParams(id, field);
    if (cell == null) return false;
    const params = { ...cell, reason };
    store.getProps().onCellEditStart?.(params, event);
    events.publish("cellEditStart", params, event);
  }
  return event?.defaultTablePrevented !== true;
}

/** Runs the callback and the event of a stop. Returns false if the app prevents it. */
function reportStop(
  table: Table,
  { id, field }: EditUnit,
  reason: EditStopReason,
  event: TableDomEvent | null,
) {
  const { api, events, store } = table;
  if (field == null) {
    const row = api.getRow(id);
    if (row == null) return false;
    const params = { id, row, reason };
    store.getProps().onRowEditStop?.(params, event);
    events.publish("rowEditStop", params, event);
  } else {
    const cell = api.getCellParams(id, field);
    if (cell == null) return false;
    const params = { ...cell, reason };
    store.getProps().onCellEditStop?.(params, event);
    events.publish("cellEditStop", params, event);
  }
  return event?.defaultTablePrevented !== true;
}

/** Creates the way that the keys, the pointer and the methods take to the edit mode. */
export default function createEditRequests(
  table: Table,
  modes: () => EditModes,
): EditRequests {
  const isRowMode = () => table.store.getProps().editMode === "row";
  const getUnit = ({ id, field }: CellAddress): EditUnit => ({
    id,
    field: isRowMode() ? null : field,
  });

  return {
    isRowMode,
    getUnit,
    isClosing: (cell) => modes().isClosing(getUnit(cell)),
    start(cell, reason, event, options = {}) {
      const unit = getUnit(cell);
      if (modes().isEditing(unit)) return;
      if (reportStart(table, unit, reason, event)) modes().start(unit, options);
    },
    stop(unit, reason, event, options = {}) {
      if (!modes().isEditing(unit) || modes().isClosing(unit)) return;
      if (reportStop(table, unit, reason, event)) modes().stop(unit, options);
    },
  };
}
