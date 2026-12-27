import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { FOOTER_ATTRIBUTE } from "../../features/exporting/utils/print-attributes";
import { hasPages } from "../../features/pagination/utils/create-pages";
import { hasFooter } from "../../features/row-layout/utils/edge-spaces";
import hasCheckboxSelection from "../../features/selection/utils/has-checkbox-selection";
import selectSelectedCount from "../../features/selection/utils/select-selected-count";
import selectsRowOnClick from "../../features/selection/utils/selects-row-on-click";
import {
  fitsSmallestPage,
  PageButtons,
  PageSizeSelect,
  RowCountText,
  RowRangeText,
} from "./PageControls";
import { useSlots } from "./shell-context";
import useLabels from "./use-labels";
import useTableProps from "./use-table-props";

/** Whether a person can select rows with a checkbox or with a click on a row. */
function hasRowSelection(table: Table): boolean {
  if (selectsRowOnClick(table)) return true;
  return hasCheckboxSelection(table.store.getProps());
}

/**
 * Says how many rows are selected. On a narrow table it has its own line, which stays there while it
 * is blank, so the first selected row does not make the footer higher.
 */
function SelectedCount() {
  const { selectedRows } = useLabels();
  const count = useTableValue(selectSelectedCount);
  const isReserved = useTableValue(hasRowSelection);
  if (count === 0 && !isReserved) return null;
  return (
    <div className="@max-[30rem]:h-5 @max-[30rem]:basis-full @max-[30rem]:truncate @[30rem]:empty:hidden">
      {count === 0 ? null : (
        // `dir` keeps the order of a text in another language than the page.
        <span dir="auto">{selectedRows(count)}</span>
      )}
    </div>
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
  const CountText = isPaged ? RowRangeText : RowCountText;
  return (
    // The least height is the one of the page buttons, so a footer with only a text is as high.
    <div className="flex min-h-10 pointer-coarse:min-h-11 flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted @max-[30rem]:gap-x-2">
      {hideFooterSelectedRowCount === true ? null : <SelectedCount />}
      {/* The page buttons stay beside the page size. Without enough room, the range between them
          breaks into two lines. */}
      <div className="ms-auto flex flex-nowrap items-center gap-x-5 @max-[30rem]:gap-x-2">
        {hasControls && autoPageSize !== true ? <PageSizeSelect /> : null}
        {hasRowCount ? <CountText /> : null}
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
