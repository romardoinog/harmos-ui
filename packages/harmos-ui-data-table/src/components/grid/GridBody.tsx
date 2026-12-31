import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import {
  DEFAULT_ROW_HEIGHT,
  DENSITY_FACTORS,
} from "../../features/row-layout/constants";
import {
  getEndSpace,
  getPinnedEndSpace,
} from "../../features/row-layout/utils/edge-spaces";
import selectRowSizes from "../../features/row-layout/utils/select-row-sizes";
import { type RowId } from "../../features/rows/types";
import { useHasFormulaSession } from "../formulas/formula-session";
import RowDropMark from "../rows/RowDropMark";
import lazyPart from "../shell/lazy-part";
import { useSlots } from "../shell/shell-context";
import BodyRow from "./BodyRow";
import { hasShownColumn } from "./control-columns";
import createHeightObserver from "./create-height-observer";
import GridRow from "./GridRow";
import { useHeadSizes } from "./head-sizes";
import { selectRowCounts } from "./row-counts";
import useShownRows from "./use-shown-rows";

// A shadow of one pixel covers the hair of the rows that some zoom levels show at the edge: under
// the titles, and at the end of the table. The rows at the end also get their line this way.
const TOP_CLASS = "sticky z-2 bg-card [box-shadow:0_-1px_0_var(--color-card)]";
const BOTTOM_CLASS =
  "sticky z-2 bg-card [box-shadow:0_calc(var(--default-border-width)*-1)_0_var(--color-line),0_1px_0_var(--color-card)]";

const FormulaHighlights = lazyPart(
  () => import("../formulas/FormulaHighlights"),
);

/** The frames of the formula in edit mode. Their code loads when a formula field takes the focus. */
function OpenFormulaHighlights() {
  const hasSession = useHasFormulaSession();
  if (!hasSession) return null;
  return (
    <Suspense fallback={null}>
      <FormulaHighlights />
    </Suspense>
  );
}

/** The rows that stay in view at one edge while the others scroll. */
function PinnedRows({
  ids,
  ariaStart,
  side,
}: {
  ids: ReadonlyArray<RowId>;
  ariaStart: number;
  side: "top" | "bottom";
}) {
  const { totalHeight } = useHeadSizes();
  const isCards = useTableValue(showsCards);
  const rowHeight = useTableValue(({ api, store }) => {
    const { rowHeight: height = DEFAULT_ROW_HEIGHT } = store.getProps();
    return Math.round(height * DENSITY_FACTORS[api.getDensity()]);
  });
  const hasColumn = useTableValue(hasShownColumn);
  const endSpace = useTableValue(getPinnedEndSpace);
  if (ids.length === 0 || !hasColumn) return null;
  const isTop = side === "top";
  const stickyClass = isTop ? TOP_CLASS : BOTTOM_CLASS;
  return (
    <div
      role="presentation"
      // A card is high, and pinned cards would cover the ones between them.
      className={isCards ? undefined : stickyClass}
      style={isTop ? { top: totalHeight } : { bottom: 0 }}
    >
      {ids.map((id, index) => {
        const isLast = !isTop && index === ids.length - 1;
        const ownSpace = isLast ? endSpace : 0;
        return (
          <GridRow
            key={id}
            id={id}
            index={index}
            ariaRowIndex={ariaStart + index}
            isLast={isLast}
            hasEndSpace={ownSpace > 0}
            height={isCards ? null : rowHeight + ownSpace}
          />
        );
      })}
    </div>
  );
}

/** Whether the first row in view has data. A row that still loads has no cells to measure. */
function hasLoadedRow({ api, selectors }: Table) {
  const id = selectors.pageRowIds()[selectors.renderRange().firstRowIndex];
  const node = id === undefined ? null : api.getRowNode(id);
  return node != null && node.type !== "skeleton";
}

/** Sizes the columns of `autosizeOnMount` once, as soon as the first rows show as a table. */
function useAutosizeOnMount(hasRows: boolean) {
  const { api, store } = useTable();
  const isDone = useRef(false);
  const isCards = useTableValue(showsCards);
  // A card is as wide as the table, so its cells do not tell how wide a column must be.
  const isReady = useTableValue(hasLoadedRow) && hasRows && !isCards;
  // No layout effect: on the first render it would run before the ref of the root is set, and
  // `autosizeColumns` finds the cells through the root.
  useEffect(() => {
    const { autosizeOnMount, autosizeOptions } = store.getProps();
    if (!isReady || isDone.current) return;
    isDone.current = true;
    if (autosizeOnMount === true) void api.autosizeColumns(autosizeOptions);
  }, [api, store, isReady]);
}

/** Measures the rows after each render of the body. Returns the function that adds a row. */
function useHeightObserver() {
  const table = useTable();
  const [{ observe, measure }] = useState(() => createHeightObserver(table));
  // A new width of a column can break the texts of a row into more lines, so it renders the body.
  useTableValue(({ selectors }) => selectors.columns());
  // Without a list, because new rows, new columns and a new density all change the heights.
  useLayoutEffect(measure);
  return observe;
}

/** The rows: the pinned ones at both edges, and between them the ones of the page in view. */
export default function GridBody() {
  const table = useTable();
  const { elements } = table;
  const slot = useSlots();
  const observe = useHeightObserver();
  const setRows = useCallback(
    (element: HTMLDivElement | null) => {
      elements.rows = element;
    },
    [elements],
  );
  const shownIndexes = useShownRows();
  const rowIds = useTableValue(({ selectors }) => selectors.pageRowIds());
  const positions = useTableValue(({ selectors }) => selectors.rowPositions());
  const { heights, autoIds, spacings } = useTableValue(selectRowSizes);
  const counts = useTableValue(selectRowCounts);
  const endSpace = useTableValue(getEndSpace);
  useAutosizeOnMount(shownIndexes.length > 0);

  const hasEnd = counts.bottomIds.length > 0;
  return (
    <div role="rowgroup" className={slot.body}>
      <PinnedRows ids={counts.topIds} ariaStart={counts.topStart} side="top" />
      <div
        ref={setRows}
        role="presentation"
        className="relative"
        style={{ height: positions.totalHeight }}
      >
        {shownIndexes.map((index) => {
          const id = rowIds[index];
          if (id === undefined) return null;
          const ownSpace = index === rowIds.length - 1 ? endSpace : 0;
          const height = (heights[index] ?? 0) + ownSpace;
          return (
            <BodyRow
              key={id}
              id={id}
              index={index}
              ariaRowIndex={counts.pageStart + index}
              isLast={!hasEnd && index === rowIds.length - 1}
              hasEndSpace={ownSpace > 0}
              height={autoIds.has(id) ? null : height}
              top={positions.tops[index] ?? 0}
              spaceAbove={spacings?.[index]?.top ?? 0}
              spaceBelow={spacings?.[index]?.bottom ?? 0}
              observe={observe}
            />
          );
        })}
        <RowDropMark />
        <OpenFormulaHighlights />
      </div>
      <PinnedRows
        ids={counts.bottomIds}
        ariaStart={counts.bottomStart}
        side="bottom"
      />
    </div>
  );
}
