import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import isNarrowTable from "../../core/utils/is-narrow-table";
import showsCards from "../../core/utils/shows-cards";
import { FOOTER_ATTRIBUTE } from "../../features/exporting/utils/print-attributes";
import { hasPages } from "../../features/pagination/utils/create-pages";
import { hasFooter } from "../../features/row-layout/utils/edge-spaces";
import { ROOT_ROW_ID } from "../../features/rows/types";
import selectSelectedCount from "../../features/selection/utils/select-selected-count";
import getDescendantCount from "../rows/get-descendant-count";
import {
  fitsSmallestPage,
  hasPageSizeMenu,
  PageButtons,
  PageSizeMenu,
  PageSizeSelect,
  RowRangeText,
} from "./PageControls";
import { useSlots } from "./shell-context";
import useLabels from "./use-labels";
import useTableProps from "./use-table-props";

/**
 * Whether the range stands at the start of the footer and the page buttons at the end. A phone and
 * the cards have one row, with the selected count as a small line under the range.
 */
function isCompactFooter(table: Table): boolean {
  return showsCards(table) || isNarrowTable(table);
}

/** Says how many rows are selected, while there is a selection. */
function SelectedCount({ isCompact }: { isCompact: boolean }) {
  const { selectedRows } = useLabels();
  const count = useTableValue(selectSelectedCount);
  if (count === 0) return null;
  return (
    // `dir` keeps the order of a text in another language than the page.
    <span dir="auto" className={isCompact ? "max-w-full truncate text-xs" : ""}>
      {selectedRows(count)}
    </span>
  );
}

/** Returns the number of rows of the app that show, also the ones inside of a closed group. */
function getTotalCount(table: Table): number {
  const { nodes, isNested } = table.selectors.rowTree();
  const root = nodes.get(ROOT_ROW_ID) ?? null;
  const isServer = table.store.getProps().dataSource != null;
  // The pages count only the top level, and a server alone knows what its closed groups hold.
  return isNested && !isServer && root != null
    ? getDescendantCount(table, root)
    : table.api.getRowCount();
}

/** Says how many rows there are, for a table without pages or with a single one. */
function RowCountText({ isCompact }: { isCompact: boolean }) {
  const { totalRows } = useLabels();
  const count = useTableValue(getTotalCount);
  // A server can leave the number open, and then the loaded rows and its guess are the news.
  if (count < 0) return <RowRangeText isCompact={isCompact} />;
  return (
    // `dir` keeps the order of a text in another language than the page.
    <span dir="auto" className="whitespace-nowrap tabular-nums">
      {totalRows(count)}
    </span>
  );
}

function DefaultFooter() {
  const {
    autoPageSize,
    hideFooterPagination,
    hideFooterRowCount,
    hideFooterSelectedRowCount,
  } = useTableProps();
  const hasRowCount = hideFooterRowCount !== true;
  // The number of rows takes the place of the page controls. Without it, the footer would be empty,
  // so the controls stay.
  const isPaged = useTableValue(
    (table) => hasPages(table) && !(hasRowCount && fitsSmallestPage(table)),
  );
  const hasControls = isPaged && hideFooterPagination !== true;
  const isCompact = useTableValue(isCompactFooter);
  const isNarrow = useTableValue(isNarrowTable);
  const hasMenu = useTableValue(hasPageSizeMenu) && hasControls;
  const hasSelect = hasControls && autoPageSize !== true && !isNarrow;

  let countText = null;
  if (hasRowCount && hasMenu) countText = <PageSizeMenu hasRange />;
  else if (hasRowCount) {
    const CountText = isPaged ? RowRangeText : RowCountText;
    countText = <CountText isCompact={isCompact} />;
  }
  const selectedCount =
    hideFooterSelectedRowCount === true ? null : (
      <SelectedCount isCompact={isCompact} />
    );
  return (
    // The least height is the one of the page buttons, so a footer with only a text is as high.
    <div
      className={`flex min-h-10 pointer-coarse:min-h-11 items-center gap-x-5 gap-y-2 text-sm text-muted @max-[30rem]:gap-x-2 ${isCompact ? "" : "flex-wrap"}`}
    >
      {isCompact ? (
        // Both lines fit in the least height of the footer, so the first selected row moves nothing.
        // The button of `PageSizeMenu` fills this box, which is why the box is `relative`.
        <div className="relative flex min-w-0 flex-col items-start justify-center self-stretch">
          {countText}
          {selectedCount}
        </div>
      ) : (
        selectedCount
      )}
      {/* The page buttons stay beside the page size. Without enough room, a range between them
          breaks into two lines. */}
      <div className="ms-auto flex flex-nowrap items-center gap-x-5 @max-[30rem]:gap-x-2">
        {hasSelect ? <PageSizeSelect /> : null}
        {hasMenu && !hasRowCount ? <PageSizeMenu hasRange={false} /> : null}
        {isCompact ? null : countText}
        {hasControls ? <PageButtons /> : null}
      </div>
    </div>
  );
}

/** The part below the grid: the selected rows and the pages, or the footer of the app. */
export default function Footer() {
  const { slots } = useTableProps();
  const slot = useSlots();
  if (!useTableValue(hasFooter)) return null;
  const Content = slots?.footer ?? DefaultFooter;
  return (
    <div {...{ [FOOTER_ATTRIBUTE]: "" }} className={slot.footer}>
      <Content />
    </div>
  );
}
