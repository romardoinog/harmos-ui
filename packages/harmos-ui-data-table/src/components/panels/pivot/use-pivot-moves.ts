import { useEffect, useId, useRef } from "react";

import { useTable, useTableValue } from "../../../core/table-context";
import { type PivotModel } from "../../../features/pivoting/types";
import { type ColumnState } from "../../../types/column";
import { useAnnounce } from "../../shell/shell-context";
import useLabels from "../../shell/use-labels";
import useTableProps from "../../shell/use-table-props";
import useDragMove, { type DragMove, type DropPlace } from "../use-drag-move";
import getValueFunctions from "./get-value-functions";
import {
  fromDropKey,
  movePivotField,
  type PivotArea,
  type PivotEntryId,
  toDropKey,
} from "./pivot-areas";

/** The moves of the pivot panel. */
export interface PivotMoves {
  drag: DragMove;
  /** Moves a field to an index of an area, or out of the pivot if the area is null. */
  move: (entry: PivotEntryId, area: PivotArea | null, index?: number) => void;
  canUseAsValue: (field: string) => boolean;
  /** The id of the menu button of a field, which gets the focus after a move. */
  getMenuId: (entry: PivotEntryId) => string;
  /** The id of the search, which gets the focus if it hides the moved field. */
  searchId: string;
}

/** Counts without the dragged field. A place in an area but on no field is its end. */
function getDropIndex(
  model: PivotModel,
  dragged: PivotEntryId,
  target: PivotEntryId,
  side: DropPlace["side"],
) {
  if (target.area == null || target.field === "") return Infinity;
  const others = model[target.area].filter(
    ({ field }) => field !== dragged.field,
  );
  const index = others.findIndex(({ field }) => field === target.field);
  return side === "before" ? index : index + 1;
}

/** Returns a function that says where a field is now, or that it left the pivot. */
function useMoveAnnouncer(fields: ReadonlyMap<string, ColumnState>) {
  const labels = useLabels();
  const announce = useAnnounce();
  const areaTitles: Readonly<Record<PivotArea, string>> = {
    rows: labels.pivotRows,
    columns: labels.pivotColumns,
    values: labels.pivotValues,
  };
  return (model: PivotModel, area: PivotArea | null, field: string) => {
    const title = fields.get(field)?.headerName ?? field;
    if (area == null) {
      announce(labels.pivotFieldRemoved(title));
      return;
    }
    const index = model[area].findIndex((entry) => entry.field === field);
    announce(labels.pivotFieldMoved(title, areaTitles[area], index + 1));
  };
}

/**
 * Returns a function that names the element to focus after the next change of the model. The search
 * gets the focus if it hides that element.
 */
function useFocusAfterMove(model: PivotModel, searchId: string) {
  const focusIdRef = useRef<string | null>(null);
  // A move between areas makes a new button, which exists only after the model has changed.
  useEffect(() => {
    if (focusIdRef.current == null) return;
    const menuButton = document.getElementById(focusIdRef.current);
    (menuButton ?? document.getElementById(searchId))?.focus();
    focusIdRef.current = null;
  }, [model, searchId]);
  return (id: string) => {
    focusIdRef.current = id;
  };
}

/** Moves the fields of the pivot with a drag or a menu, and tells a screen reader about it. */
export default function usePivotMoves(
  fields: ReadonlyMap<string, ColumnState>,
): PivotMoves {
  const { api } = useTable();
  const props = useTableProps();
  const labels = useLabels();
  const announceMove = useMoveAnnouncer(fields);
  const model = useTableValue((table) => table.api.getPivotModel());
  const id = useId();
  const searchId = `${id}-search`;
  const getMenuId = (entry: PivotEntryId) => `${id}-${toDropKey(entry)}`;

  const focusAfterMove = useFocusAfterMove(model, searchId);

  function getFunctions(field: string) {
    const column = fields.get(field) ?? null;
    return column == null ? [] : getValueFunctions(props, column, labels);
  }

  function applyMove(
    entry: PivotEntryId,
    area: PivotArea | null,
    index = Infinity,
  ) {
    const aggFunc = getFunctions(entry.field)[0]?.value ?? "";
    const next = movePivotField(model, entry, { area, index }, aggFunc);
    api.setPivotModel(next);
    announceMove(next, area, entry.field);
  }

  const drag = useDragMove({
    canDrop(key, place) {
      const dragged = fromDropKey(key);
      const { area } = fromDropKey(place.key);
      if (key === place.key) return false;
      if (area == null) return dragged.area != null;
      if (area !== "values" || dragged.area === "values") return true;
      return getFunctions(dragged.field).length > 0;
    },
    onDrop(key, place) {
      const dragged = fromDropKey(key);
      const target = fromDropKey(place.key);
      const index = getDropIndex(model, dragged, target, place.side);
      applyMove(dragged, target.area, index);
    },
  });

  return {
    drag,
    getMenuId,
    searchId,
    canUseAsValue: (field) => getFunctions(field).length > 0,
    move(entry, area, index) {
      focusAfterMove(getMenuId({ area, field: entry.field }));
      applyMove(entry, area, index);
    },
  };
}
