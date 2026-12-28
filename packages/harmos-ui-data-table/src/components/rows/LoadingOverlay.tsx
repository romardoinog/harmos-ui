import CircularProgress from "@romardoinog/harmos-ui/CircularProgress";
import LinearProgress from "@romardoinog/harmos-ui/LinearProgress";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { hasPages } from "../../features/pagination/utils/create-pages";
import {
  DEFAULT_ROW_HEIGHT,
  DENSITY_FACTORS,
} from "../../features/row-layout/constants";
import RowNumberPlace from "../grid/RowNumberPlace";
import { useSlots } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import SkeletonCells from "./SkeletonCells";

/** More rows than a screen has. */
const MAX_SKELETON_ROWS = 50;

/** Returns the height of a row without its own height, in pixels. */
export function getRowHeight({ api, store }: Table): number {
  const { rowHeight = DEFAULT_ROW_HEIGHT } = store.getProps();
  return Math.round(rowHeight * DENSITY_FACTORS[api.getDensity()]);
}

/** Returns how many rows fill the place of the rows. */
function getSkeletonCount(table: Table): number {
  const { api, selectors, store } = table;
  const rowsCount = selectors.pageRowIds().length;
  if (rowsCount > 0) return Math.min(rowsCount, MAX_SKELETON_ROWS);
  const { viewportHeight } = store.getState();
  const { height, loadingRowCount = 10 } = store.getProps();
  let count = loadingRowCount;
  if (height != null && viewportHeight > 0) {
    count = Math.ceil(viewportHeight / getRowHeight(table));
  } else if (hasPages(table)) {
    const { pageSize } = api.getPaginationModel();
    if (pageSize > 0) count = Math.min(count, pageSize);
  }
  return Math.min(count, MAX_SKELETON_ROWS);
}

/** Grey rows at the places of the columns. */
function SkeletonRows({ hasRows }: { hasRows: boolean }) {
  const slot = useSlots();
  const count = useTableValue(getSkeletonCount);
  const rowHeight = useTableValue(getRowHeight);
  const isCards = useTableValue(showsCards);
  const width = useTableValue(({ selectors, store }) => {
    const isList = store.getProps().listView === true;
    return isList ? 0 : selectors.columns().totalWidth;
  });
  // The rows stand outside of the scroll area, so they follow it to stay under their titles.
  const scrollStart = useTableValue(
    ({ store }) => store.getState().scrollStart,
  );
  return (
    <div
      aria-hidden="true"
      // A click must not reach a row that nobody can see.
      className={`overflow-hidden bg-card text-sm ${hasRows ? "pointer-events-auto" : ""}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          data-auto={isCards || undefined}
          className={slot.row}
          style={
            isCards
              ? undefined
              : { height: rowHeight, width, marginInlineStart: -scrollStart }
          }
        >
          <RowNumberPlace className="border-b bg-card" />
          <SkeletonCells />
        </div>
      ))}
    </div>
  );
}

/** What shows that the rows load: a line, a circle or grey rows. */
export default function LoadingOverlay({ hasRows }: { hasRows: boolean }) {
  const slot = useSlots();
  const { loading } = useLabels();
  const { loadingVariant, loadingVariantWithoutRows } = useTableProps();
  const variant = hasRows
    ? (loadingVariant ?? "linear-progress")
    : (loadingVariantWithoutRows ?? "skeleton");
  if (variant === "skeleton") return <SkeletonRows hasRows={hasRows} />;

  if (variant === "linear-progress") {
    const bar = <LinearProgress aria-label={loading} className="w-full" />;
    // Without rows, the empty place keeps the table from jumping when they arrive.
    return hasRows ? bar : <div className="min-h-40">{bar}</div>;
  }
  const circle = <CircularProgress aria-label={loading} />;
  if (!hasRows) return <div className={slot.empty}>{circle}</div>;
  // The rows stay readable under the circle. A long table shows it in the part in view.
  return (
    <div className="grid size-full place-items-center bg-card/60">
      <div className="sticky inset-y-10 grid py-10">{circle}</div>
    </div>
  );
}
