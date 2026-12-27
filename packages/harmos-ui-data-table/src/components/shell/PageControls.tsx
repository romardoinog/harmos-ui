import IconButton from "@romardoinog/harmos-ui/IconButton";
import Select from "@romardoinog/harmos-ui/Select";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isTableLoading from "../../core/utils/is-table-loading";
import { type PaginationProps } from "../../features/pagination/types";
import { hasPages } from "../../features/pagination/utils/create-pages";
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
    <div className="flex items-center gap-2">
      {/* A phone has no room for the text beside the buttons. The field has the same name. */}
      <span aria-hidden="true" className="hidden @md:inline">
        {labels.rowsPerPage}
      </span>
      <Select
        aria-label={labels.rowsPerPage}
        size="small"
        className="w-24"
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

/** Says how many rows there are, for a table without pages. */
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
  const isWhole = useTableValue((table) => !hasPages(table));
  const { estimatedRowCount } = useTableProps();
  const { page, pageSize } = useTableValue((table) =>
    table.api.getPaginationModel(),
  );
  const count = useTableValue((table) => table.api.getRowCount());
  const loadedCount = useTableValue(
    (table) => table.selectors.pageRowIds().length,
  );

  const first = isWhole || pageSize < 0 ? 0 : page * pageSize;
  let to = count;
  // Without a count, only the loaded rows tell where the page ends. Before they arrive and after an
  // error nothing is known, so the text of a full page keeps the place and does not show.
  const isUnknown = count < 0 && loadedCount === 0;
  if (count < 0) to = first + (isUnknown ? Math.max(pageSize, 0) : loadedCount);
  else if (pageSize >= 0) to = Math.min(first + pageSize, count);
  return (
    <span
      dir="auto"
      className={`whitespace-nowrap tabular-nums ${isUnknown ? "invisible" : ""}`}
    >
      {displayedRows({
        from: to === 0 ? 0 : first + 1,
        to,
        count,
        estimated: estimatedRowCount ?? null,
      })}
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
  const hasNextPage = useTableValue(
    (table) => table.api.getPaginationMeta().hasNextPage,
  );
  // A button that turns off loses the focus, so it stays on while a person goes from page to page.
  const isUnknown = useTableValue((table) => {
    if (table.selectors.pageRowIds().length > 0) return false;
    return page === 0 || !isTableLoading(table);
  });

  let isLastPage = pageSize < 0 || (page + 1) * pageSize >= count;
  if (count < 0) {
    isLastPage = pageSize < 0 || hasNextPage === false || isUnknown;
  }
  return (
    // The margin puts the last icon in line with the cells above.
    <div className="-me-2.5 flex">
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
