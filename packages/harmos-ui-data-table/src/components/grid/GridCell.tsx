import { memo, useRef } from "react";

import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { isEmptyOnCard } from "../../core/utils/is-left-out-of-card";
import {
  type CellClassName,
  type PinnedSide,
} from "../../features/columns/types";
import { CELL_FIELD_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { getEndSpace } from "../../features/row-layout/utils/edge-spaces";
import selectRowSizes from "../../features/row-layout/utils/select-row-sizes";
import { type RowId } from "../../features/rows/types";
import { type CellCoordinates } from "../../features/selection/types";
import {
  countCells,
  getPageSelection,
} from "../../features/selection/utils/cell-blocks";
import { getSingleCell } from "../../features/selection/utils/get-copy-text";
import { type CellParams, type ColumnState } from "../../types/column";
import FillHandle from "../selection/FillHandle";
import getCellSelectionClass from "../selection/get-cell-selection-class";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import CellBody from "./CellBody";
import { getPlaceStyle } from "./column-places";
import { isControlColumn } from "./control-columns";
import getColumnTitle from "./get-column-title";
import selectPageRowIndexes from "./select-page-row-indexes";
import useCellEvents from "./use-cell-events";
import useCellParams from "./use-cell-params";
import useFocusTarget from "./use-focus-target";

/**
 * Returns the cell with the handle to fill its neighbours: the last one of a selected block, or else
 * the one that a copy would take, which follows the focus.
 */
const selectFillCell = createSelector(
  (table: Table) => {
    const { cellSelection, cellSelectionFillHandle, pinnedRows } =
      table.store.getProps();
    const isOn = cellSelection === true && cellSelectionFillHandle === true;
    return {
      model: isOn ? table.api.getCellSelectionModel() : null,
      // `getSingleCell` reads the focus, and `getPageSelection` the page and the pinned rows.
      focused: isOn ? table.store.getState().focused : null,
      pageRowIds: table.selectors.pageRowIds(),
      pinnedRows,
      columns: table.selectors.columns(),
    };
  },
  ({ model, columns }, table): CellCoordinates | null => {
    if (model == null) return null;
    const selection = getPageSelection(table);
    if (countCells(selection) <= 1) return getSingleCell(table);
    const last = [...selection].at(-1);
    if (last == null) return null;
    const [id, fields] = last;
    const field = columns.visibleFields.findLast((visibleField) =>
      fields.has(visibleField),
    );
    return field === undefined ? null : { id, field };
  },
);

/** Returns the height of a row of the page, without the space around it and its detail panel. */
function getHeightOfRow(table: Table, index: number) {
  const { selectors, store } = table;
  const { heights, autoIds } = selectRowSizes(table);
  const rowIds = selectors.pageRowIds();
  const height = heights[index] ?? 0;
  if (autoIds.size > 0) {
    const id = rowIds[index] ?? "";
    const measured = store.getState().measuredRowHeights.get(id);
    // A measured height has the space of the last row already.
    if (autoIds.has(id) && measured !== undefined) return measured;
  }
  return index === rowIds.length - 1 ? height + getEndSpace(table) : height;
}

/** Returns the height of a cell that covers the rows below it. Null for every other cell. */
function getSpanHeight(table: Table, id: RowId, rowSpan: number) {
  if (rowSpan === 1) return null;
  const start = selectPageRowIndexes(table).get(id) ?? null;
  // A row that just left the page reads its height once more before React removes it.
  if (start == null) return 0;
  const last = start + rowSpan - 1;
  const { tops } = table.selectors.rowPositions();
  const { spacings } = selectRowSizes(table);
  const getRowTop = (index: number) =>
    (tops[index] ?? 0) + (spacings?.[index]?.top ?? 0);
  // The last row can have an open panel, which stands below the cell.
  return getRowTop(last) + getHeightOfRow(table, last) - getRowTop(start);
}

function getOwnClass(
  className: CellClassName | undefined,
  params: CellParams,
): string | null {
  if (typeof className === "function") return className(params);
  return className ?? null;
}

/** Returns how a cell shows that `cellSelection` holds it. */
function useCellSelection(id: RowId, field: string) {
  const selectionClass = useTableValue((table) =>
    getCellSelectionClass(table, id, field),
  );
  // `aria-selected` may stand only on a cell that a person can select.
  const isSelected = useTableValue(({ api, store }) => {
    const isOn = store.getProps().cellSelection === true;
    return isOn ? api.isCellSelected(id, field) : undefined;
  });
  const hasFillHandle = useTableValue((table) => {
    const cell = selectFillCell(table);
    return cell?.id === id && cell.field === field;
  });
  return { selectionClass, isSelected, hasFillHandle };
}

/** The title of a column beside its value on a card. */
function CardLabel({ id, colDef }: { id: RowId; colDef: ColumnState }) {
  const slot = useSlots();
  const label = useTableValue((table) => {
    // An empty cell shows only for its button, which the empty label keeps at the end of the line.
    if (isEmptyOnCard(table, id, colDef.field)) return "";
    return getColumnTitle(table, colDef);
  });
  return <span className={slot.cellLabel}>{label}</span>;
}

/** What a row gives to each of its cells. Every value is a primitive, so an equal cell stays. */
export interface GridCellProps {
  id: RowId;
  field: string;
  /** The index among the shown columns, from 0. */
  index: number;
  width: number;
  side: PinnedSide | null;
  inset: number;
  colSpan: number;
  rowSpan: number;
  isCard: boolean;
}

/** One cell with its place, its events and its focus. `CellBody` draws what stands inside. */
function GridCell({
  id,
  field,
  index,
  colSpan,
  rowSpan,
  ...props
}: GridCellProps) {
  const { isCard, side, width, inset } = props;
  const slot = useSlots();
  const params = useCellParams(id, field);
  const events = useCellEvents(id, field);
  const ref = useRef<HTMLDivElement | null>(null);
  // An editor takes the focus itself, and after the edit the cell takes it back.
  const refreshKey = params?.cellMode === "edit" ? null : params?.tabIndex;
  const target = { kind: "cell", id, field } as const;
  const handleFocus = useFocusTarget(ref, target, refreshKey);

  const height = useTableValue((table) => getSpanHeight(table, id, rowSpan));
  const selection = useCellSelection(id, field);
  const getCellClassName = useTableValue(
    ({ store }) => store.getProps().getCellClassName,
  );
  if (params == null) return null;

  const { colDef, cellMode, isEditable } = params;
  // With `cellSelection`, a click selects the cell, and its ring closes the line around a range.
  const hasClickRing = isEditable || selection.isSelected !== undefined;
  const isControl = isControlColumn(colDef);
  const placeStyle = isCard ? null : getPlaceStyle({ width, side, inset });
  return (
    <div
      ref={ref}
      role="gridcell"
      tabIndex={-1}
      {...{ [CELL_FIELD_ATTRIBUTE]: field }}
      aria-colindex={index + 1}
      aria-colspan={colSpan > 1 ? colSpan : undefined}
      aria-rowspan={rowSpan > 1 ? rowSpan : undefined}
      aria-selected={selection.isSelected}
      data-align={colDef.align}
      data-click-ring={hasClickRing || undefined}
      data-control={isControl || undefined}
      data-edit={cellMode === "edit" || undefined}
      data-pinned={isCard ? undefined : (side ?? undefined)}
      className={joinClasses(
        slot.cell,
        selection.selectionClass,
        getOwnClass(colDef.cellClassName, params),
        getCellClassName?.(params),
      )}
      style={{ ...placeStyle, height: height ?? undefined }}
      onFocus={handleFocus}
      {...events}
    >
      {isCard && !isControl ? <CardLabel id={id} colDef={colDef} /> : null}
      <CellBody params={params} isCard={isCard} />
      {selection.hasFillHandle ? <FillHandle id={id} field={field} /> : null}
    </div>
  );
}

export default memo(GridCell);
