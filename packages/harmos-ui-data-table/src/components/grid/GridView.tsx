import { type FocusEvent, type RefObject, useCallback, useRef } from "react";

import { CHECK_FIELD } from "../../core/fields";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isTableLoading from "../../core/utils/is-table-loading";
import showsCards from "../../core/utils/shows-cards";
import { DETAIL_PANEL_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { getPinnedEndSpace } from "../../features/row-layout/utils/edge-spaces";
import selectRowSizes from "../../features/row-layout/utils/select-row-sizes";
import { getRowHeight } from "../rows/LoadingOverlay";
import { useSlots } from "../shell/shell-context";
import GridBody from "./GridBody";
import GridHead from "./GridHead";
import GridHeadScrollButtons from "./GridHeadScrollButtons";
import GridHeadSortBar from "./GridHeadSortBar";
import { selectHeadSizes } from "./head-sizes";
import { selectRowCounts } from "./row-counts";

/** Returns the number of cells in a row. The list view has one, and one more with checkboxes. */
function getColumnCount({ selectors, store }: Table) {
  const { visibleFields } = selectors.columns();
  if (store.getProps().listView !== true) return visibleFields.length;
  return visibleFields.includes(CHECK_FIELD) ? 2 : 1;
}

/** Cards and the list view have no columns, so they are as wide as the table. */
function getGridWidth(table: Table): number | undefined {
  const hasColumns =
    !showsCards(table) && table.store.getProps().listView !== true;
  return hasColumns ? table.selectors.columns().totalWidth : undefined;
}

/**
 * Returns the corners for the cells that stand in a corner of the frame. A side that the cells do
 * not reach gets a corner of 0.
 */
function getCellCorners(table: Table): string {
  const { viewportWidth, viewportHeight } = table.store.getState();
  const width = getGridWidth(table) ?? viewportWidth;
  const { topIds, bottomIds } = selectRowCounts(table);
  const pinnedCount = topIds.length + bottomIds.length;
  const height =
    selectHeadSizes(table).totalHeight +
    pinnedCount * getRowHeight(table) +
    getPinnedEndSpace(table) +
    table.selectors.rowPositions().totalHeight;
  const spaceBelow = selectRowSizes(table).spacings?.at(-1)?.bottom ?? 0;
  const isAtBottom =
    height >= viewportHeight && (spaceBelow === 0 || bottomIds.length > 0);
  const end =
    width >= viewportWidth
      ? "[--end-corner:var(--frame-end-corner)]"
      : "[--end-corner:0px]";
  const bottom = isAtBottom
    ? "[--bottom-corner:var(--frame-bottom-corner)]"
    : "[--bottom-corner:0px]";
  return `${end} ${bottom}`;
}

/** Whether a person can select more than one row or cell. */
function canSelectMany({ store }: Table): boolean {
  const { rowSelection, disableMultipleRowSelection, cellSelection } =
    store.getProps();
  if (cellSelection === true) return true;
  return rowSelection !== false && disableMultipleRowSelection !== true;
}

/**
 * Whether an element is a part of the grid for the focus. A detail panel stands in the grid, but a
 * person who works in it has left the cells.
 */
function isInGrid(grid: Element, element: EventTarget | null): boolean {
  if (!(element instanceof Element) || !grid.contains(element)) return false;
  const panel = element.closest(`[${DETAIL_PANEL_ATTRIBUTE}]`);
  // In a table that itself stands in a panel, `closest` finds that outer panel.
  return panel == null || !grid.contains(panel);
}

/** Whether titles stand above cards. `listView` takes the titles away, also with `layout="cards"`. */
function hasCardTitles(table: Table): boolean {
  return showsCards(table) && selectHeadSizes(table).rowCount > 0;
}

/** The buttons for the titles of the cards. A grid may hold only rows, so they stand before it. */
function CardTitleButtons({
  titlesRef,
}: {
  titlesRef: RefObject<HTMLDivElement | null>;
}) {
  const hasTitles = useTableValue(hasCardTitles);
  if (!hasTitles) return null;
  return (
    <>
      <GridHeadSortBar />
      <GridHeadScrollButtons rowRef={titlesRef} />
    </>
  );
}

/** The scroll area with the grid: its role, its counts, its titles and its rows. */
export default function GridView() {
  const { elements, store } = useTable();
  const slot = useSlots();
  const label = useTableValue((table) => table.store.getProps().label);
  const isNested = useTableValue(
    ({ selectors }) => selectors.rowTree().isNested,
  );
  const { total } = useTableValue(selectRowCounts);
  const columnCount = useTableValue(getColumnCount);
  const width = useTableValue(getGridWidth);
  const isBusy = useTableValue(isTableLoading);
  const isCards = useTableValue(showsCards);
  const titlesRef = useRef<HTMLDivElement | null>(null);
  const hasCellSelection = useTableValue((table) => {
    return table.store.getProps().cellSelection === true;
  });
  const corners = useTableValue(getCellCorners);
  const isMultiple = useTableValue(canSelectMany);
  const setViewport = useCallback(
    (element: HTMLDivElement | null) => {
      elements.viewport = element;
    },
    [elements],
  );

  /** Only a focus inside of the grid counts, so a change of the rows takes none from the toolbar. */
  function handleBlur({ currentTarget, relatedTarget }: FocusEvent) {
    if (isInGrid(currentTarget, relatedTarget)) return;
    store.setState({ hasFocus: false });
  }

  return (
    <div
      ref={setViewport}
      className={
        // `isolate` keeps the buttons over the titles below the loading cover and other layers.
        isCards
          ? "isolate min-h-0 flex-auto overflow-x-hidden overflow-y-auto"
          : `min-h-0 flex-auto overflow-auto overscroll-x-contain ${corners}`
      }
    >
      <CardTitleButtons titlesRef={titlesRef} />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: both roles are interactive. */}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles take a name. */}
      <div
        role={isNested ? "treegrid" : "grid"}
        aria-label={label}
        aria-rowcount={total}
        aria-colcount={columnCount}
        aria-multiselectable={isMultiple || undefined}
        aria-busy={isBusy || undefined}
        className={`${slot.table} ${hasCellSelection ? "select-none" : ""}`}
        style={{ width }}
        onBlur={handleBlur}
      >
        <GridHead titlesRef={titlesRef} />
        <GridBody />
      </div>
    </div>
  );
}
