import IconButton from "@romardoinog/harmos-ui/IconButton";
import Select from "@romardoinog/harmos-ui/Select";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isTableLoading from "../../core/utils/is-table-loading";
import { type PaginationProps } from "../../features/pagination/types";
import {
  getKnownCount,
  isPagedByApp,
} from "../../features/pagination/utils/create-pages";
import selectPageRange from "../../features/pagination/utils/select-page-range";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { type DataTableLabels } from "../../types/labels";
import getDescendantCount from "../rows/get-descendant-count";
import useLabels from "./use-labels";
import useTableProps from "./use-table-props";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@romardoinog/harmos-ui/icons";

const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];

const PAGE_SIZE_CLASSES = { box: "border-edge" };

function getSizeOptions(
  sizes: NonNullable<PaginationProps["pageSizeOptions"]>,
  { allRowsPerPage, formatNumber }: DataTableLabels,
) {
  return sizes.map((size) => {
    if (typeof size === "object") return size;
    return {
      value: size,
      label: size === -1 ? allRowsPerPage : formatNumber(size),
    };
  });
}

/** Lets a person choose the number of rows on a page. */
export function PageSizeSelect() {
  const { api } = useTable();
  const labels = useLabels();
  const { pageSizeOptions = DEFAULT_PAGE_SIZES } = useTableProps();
  const { pageSize } = useTableValue((table) => table.api.getPaginationModel());
  return (
    <div className="flex shrink-0 items-center gap-2">
      {/* A phone has no room for the text beside the buttons. The field has the same name. */}
      <span aria-hidden="true" className="hidden @[30rem]:inline">
        {labels.rowsPerPage}
      </span>
      <Select
        aria-label={labels.rowsPerPage}
        size="small"
        // The field grows with its text. The largest width keeps the page buttons in the frame of a
        // phone if the app gives a size a long name.
        className="w-auto max-w-30 min-w-18"
        // The field stands in the frame of the table, so both have the same outline.
        classes={PAGE_SIZE_CLASSES}
        options={getSizeOptions(pageSizeOptions, labels)}
        value={pageSize}
        onChange={(_event, size) => {
          if (size != null) api.setPageSize(size);
        }}
      />
    </div>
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

/**
 * Whether every row fits on one page of the smallest size, so a person has no page and no size to
 * pick. False while the number of rows is unknown.
 */
export function fitsSmallestPage(table: Table): boolean {
  const { pageSizeOptions = DEFAULT_PAGE_SIZES } = table.store.getProps();
  const count = table.api.getRowCount();
  // An app often passes 0 until its rows arrive, so this number is not final.
  const isEarly = isTableLoading(table) || isPagedByApp(table);
  if (count < 0 || (count === 0 && isEarly)) return false;
  // The app can set a size below each option, and the other rows then need the page buttons.
  let smallest = table.api.getPaginationModel().pageSize;
  if (smallest < 0) smallest = Number.POSITIVE_INFINITY;
  for (const option of pageSizeOptions) {
    const size = typeof option === "object" ? option.value : option;
    // The size -1 stands for all rows.
    if (size >= 0) smallest = Math.min(smallest, size);
  }
  return count <= smallest;
}

/** Says how many rows there are, for a table without pages or with a single one. */
export function RowCountText() {
  const { totalRows } = useLabels();
  const count = useTableValue(getTotalCount);
  // A server can leave the number open, and then the loaded rows and its guess are the news.
  if (count < 0) return <RowRangeText />;
  return (
    // `dir` keeps the order of a text in another language than the page.
    <span dir="auto" className="whitespace-nowrap tabular-nums">
      {totalRows(count)}
    </span>
  );
}

/** Says which rows of all rows the page shows, for example "1–25 of 42". */
export function RowRangeText() {
  const { displayedRows } = useLabels();
  const { estimatedRowCount } = useTableProps();
  const { from, to, count, isMissing } = useTableValue(selectPageRange);
  return (
    <span
      dir="auto"
      // The hidden text keeps the place, so the buttons beside it do not move.
      className={`text-center tabular-nums ${isMissing ? "invisible" : ""}`}
    >
      {displayedRows({ from, to, count, estimated: estimatedRowCount ?? null })}
    </span>
  );
}

/** The buttons to the page before and to the next one. */
export function PageButtons() {
  const { api } = useTable();
  const { previousPage, nextPage } = useLabels();
  const { page, pageSize } = useTableValue((table) =>
    table.api.getPaginationModel(),
  );
  const count = useTableValue((table) => table.api.getRowCount());
  // A server that does not count its rows tells only with the rows of a page if another one follows.
  const isUnknown = useTableValue((table) => {
    if (getKnownCount(table) >= 0) return false;
    return isTableLoading(table) || table.selectors.pageRowIds().length === 0;
  });

  // With rows on the screen, a count below 0 means that a next page can exist.
  const isEnd = count >= 0 && (page + 1) * pageSize >= count;
  const isLastPage = pageSize < 0 || isUnknown || isEnd;
  return (
    // The margin gives the last button the same gap to the frame as the buttons of the toolbar.
    <div className="-me-(--edge-shift) flex shrink-0">
      {/* The press that opens the first or the last page disables its own button, and the focus must
          not jump to the page then. */}
      <IconButton
        aria-label={previousPage}
        focusableWhenDisabled
        disabled={page === 0}
        onClick={() => api.setPage(page - 1)}
      >
        <ChevronLeftIcon className="rtl:-scale-x-100" />
      </IconButton>
      <IconButton
        aria-label={nextPage}
        focusableWhenDisabled
        disabled={isLastPage}
        onClick={() => api.setPage(page + 1)}
      >
        <ChevronRightIcon className="rtl:-scale-x-100" />
      </IconButton>
    </div>
  );
}
