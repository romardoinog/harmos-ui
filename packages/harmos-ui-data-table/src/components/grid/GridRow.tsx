import { Fragment, memo, type Ref, useMemo } from "react";

import { CHECK_FIELD } from "../../core/fields";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isLeftOutOfCard from "../../core/utils/is-left-out-of-card";
import showsCards from "../../core/utils/shows-cards";
import { ROW_ID_ATTRIBUTE } from "../../features/focus/utils/find-element";
import hasStripedRows from "../../features/row-layout/utils/has-striped-rows";
import { type RowId, type RowNode } from "../../features/rows/types";
import selectsRowOnClick from "../../features/selection/utils/selects-row-on-click";
import RowNumber from "../formulas/RowNumber";
import SkeletonCells from "../rows/SkeletonCells";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import ColumnGap from "./ColumnGap";
import {
  type ColumnPlace,
  getCellPlaces,
  getEndGap,
  useColumnPlaces,
} from "./column-places";
import createRowEvents from "./create-row-events";
import GridCell from "./GridCell";
import ListCell from "./ListCell";

/** Where a row stands. Every value is a primitive, so an equal row stays. */
export interface GridRowProps {
  id: RowId;
  /** The number of the row for a screen reader. It counts the titles and the other pages. */
  ariaRowIndex: number;
  /** The index on the page, or among the pinned rows of its edge. */
  index: number;
  isLast: boolean;
  /** In pixels. Null for a row that takes the height of its content. */
  height: number | null;
  /** Whether the row is higher, to stay clear of the round corners of the frame. */
  hasEndSpace: boolean;
}

/** Returns the cells of a card, without the ones whose title would stand alone. */
function useCardPlaces(
  id: RowId,
  places: ReadonlyArray<ColumnPlace>,
): ReadonlyArray<ColumnPlace> {
  // One text, because a new list would render the row again after each change of the table.
  const leftOutKey = useTableValue((table) => {
    if (!showsCards(table)) return "";
    const fields: Array<string> = [];
    for (const { field } of places) {
      if (isLeftOutOfCard(table, id, field)) fields.push(field);
    }
    return fields.join("\n");
  });
  if (leftOutKey === "") return places;
  const leftOutFields = new Set(leftOutKey.split("\n"));
  return places.filter(({ field }) => !leftOutFields.has(field));
}

function RowCells({ id, node }: { id: RowId; node: RowNode }) {
  const table = useTable();
  const places = useColumnPlaces();
  const spans = useTableValue(({ selectors }) => selectors.spans());
  const isCards = useTableValue(showsCards);
  const listField = useTableValue(({ store }) => {
    const { listView, listViewColumn } = store.getProps();
    return listView === true ? (listViewColumn?.field ?? null) : null;
  });
  const cardPlaces = useCardPlaces(id, places);
  if (node.type === "skeleton") {
    return (
      <>
        <RowNumber id={id} />
        <SkeletonCells />
      </>
    );
  }

  let shownPlaces = isCards
    ? cardPlaces
    : getCellPlaces(table, id, places, spans);
  if (listField != null) {
    const checkPlace = places.find(({ field }) => field === CHECK_FIELD);
    // The list view leaves out the handle before the checkbox, so the checkbox comes first.
    shownPlaces = checkPlace == null ? [] : [{ ...checkPlace, index: 0 }];
  }
  const hasColumns = !isCards && listField == null;
  return (
    <>
      <RowNumber id={id} />
      {shownPlaces.map(({ gap, ...place }) => (
        <Fragment key={place.field}>
          {hasColumns ? <ColumnGap width={gap} /> : null}
          <GridCell id={id} isCard={isCards} {...place} />
        </Fragment>
      ))}
      {hasColumns ? (
        // The filler of the row starts after it, and not over the cell that covers these columns.
        <ColumnGap width={getEndGap(table, places, shownPlaces)} />
      ) : null}
      {listField == null ? null : (
        <ListCell id={id} field={listField} index={shownPlaces.length} />
      )}
    </>
  );
}

/** Returns whether the children of a row show. Null for a row that cannot have any. */
function getIsExpanded(table: Table, node: RowNode | null): boolean | null {
  if (node == null) return null;
  const { children, serverChildrenCount, type } = node;
  if (type !== "group" && type !== "leaf") return null;
  const hasChildren =
    (children?.length ?? 0) > 0 || (serverChildrenCount ?? 0) !== 0;
  return hasChildren ? table.api.isRowExpanded(node.id) : null;
}

/** Returns the classes that `getRowClassName` gives to a row. */
function useOwnClass({ id, index, isLast }: GridRowProps): string | null {
  const row = useTableValue(({ api }) => api.getRow(id));
  const getRowClassName = useTableValue(
    ({ store }) => store.getProps().getRowClassName,
  );
  if (row == null || getRowClassName == null) return null;
  return getRowClassName({
    id,
    row,
    indexRelativeToCurrentPage: index,
    isFirstVisible: index === 0,
    isLastVisible: isLast,
  });
}

/** One row with its state, its events and its cells. The parent places it. */
function GridRow({
  ref,
  ...props
}: GridRowProps & { ref?: Ref<HTMLDivElement> }) {
  const { id, index, isLast, height } = props;
  const table = useTable();
  const slot = useSlots();
  const node = useTableValue(({ api }) => api.getRowNode(id));
  const isNested = useTableValue(
    ({ selectors }) => selectors.rowTree().isNested,
  );
  const isExpanded = useTableValue((source) => getIsExpanded(source, node));
  const isSelected = useTableValue(({ api }) => api.isRowSelected(id));
  const canSelect = useTableValue(({ api, store }) => {
    return store.getProps().rowSelection !== false && api.isRowSelectable(id);
  });
  const hasRowClick = useTableValue(
    ({ store }) => store.getProps().onRowClick != null,
  );
  const hasClickSelection = useTableValue(selectsRowOnClick);
  const isClickable = hasRowClick || (canSelect && hasClickSelection);
  const hasRowSpans = useTableValue(
    ({ store }) => store.getProps().rowSpanning === true,
  );
  const hasStripes = useTableValue(hasStripedRows);
  const ownClass = useOwnClass(props);
  const rowEvents = useMemo(() => createRowEvents(table, id), [table, id]);
  if (node == null) return null;
  const isPinned = node.type === "pinnedRow";
  return (
    <div
      ref={ref}
      role="row"
      {...{ [ROW_ID_ATTRIBUTE]: id }}
      aria-rowindex={props.ariaRowIndex}
      aria-selected={canSelect ? isSelected : undefined}
      aria-level={isNested ? node.depth + 1 : undefined}
      aria-expanded={isExpanded ?? undefined}
      data-type={node.type}
      data-selected={(canSelect && isSelected) || undefined}
      data-clickable={isClickable || undefined}
      data-auto={height == null || undefined}
      data-last={isLast || undefined}
      data-end-space={props.hasEndSpace ? "" : undefined}
      data-pinned={isPinned || undefined}
      data-striped={(hasStripes && !isPinned && index % 2 === 1) || undefined}
      className={joinClasses(
        slot.row,
        ownClass,
        // The part of a cell that reaches over the next rows still takes the pointer.
        hasRowSpans
          ? "pointer-events-none *:pointer-events-auto"
          : "pointer-events-auto",
      )}
      style={{ height: height ?? undefined }}
      {...rowEvents}
    >
      <RowCells id={id} node={node} />
    </div>
  );
}

export default memo(GridRow);
