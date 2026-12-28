import Button from "@romardoinog/harmos-ui/Button";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import Menu, { MenuCheckboxItem } from "@romardoinog/harmos-ui/Menu";
import Select from "@romardoinog/harmos-ui/Select";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isNarrowTable from "../../core/utils/is-narrow-table";
import isTableLoading from "../../core/utils/is-table-loading";
import { type PaginationProps } from "../../features/pagination/types";
import {
  getKnownCount,
  isPagedByApp,
} from "../../features/pagination/utils/create-pages";
import selectPageRange from "../../features/pagination/utils/select-page-range";
import { scrollToPageStart } from "../../features/row-layout/utils/scroll-table";
import { type DataTableLabels } from "../../types/labels";
import { TOOLBAR_TONE } from "../toolbar/ToolbarButton";
import useLabels from "./use-labels";
import useTableProps from "./use-table-props";

import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@romardoinog/harmos-ui/icons";
import { KebabIcon } from "../toolbar/icons";

const DEFAULT_PAGE_SIZES = [10, 25, 50, 100];

const PAGE_SIZE_CLASSES = { box: "border-edge" };

/**
 * A range with at most this many characters fits in one line beside the page buttons, also on a
 * table of 320 pixels. A longer one can break into two lines.
 */
const ONE_LINE_LENGTH = 20;

/**
 * Makes the button as high as its text, so the selected count fits below it. The button is `static`,
 * so its `after` box fills the start block of the footer, which gives a finger the full height.
 */
const RANGE_BUTTON = `static min-h-0 min-w-0 gap-1 rounded-md border-0 p-0 text-sm font-normal hover:bg-transparent after:absolute after:inset-0 pointer-coarse:min-h-0 ${TOOLBAR_TONE}`;

// A print shows a copy of the footer, and an arrow on paper opens nothing.
const RANGE_BUTTON_CLASSES = { endIcon: "print:hidden" };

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

/** Returns the page sizes that a person can pick, and the current one. */
function usePageSizes() {
  const labels = useLabels();
  const { pageSizeOptions = DEFAULT_PAGE_SIZES } = useTableProps();
  const { pageSize } = useTableValue((table) => table.api.getPaginationModel());
  return { options: getSizeOptions(pageSizeOptions, labels), pageSize };
}

/** Lets a person choose the number of rows on a page. */
export function PageSizeSelect() {
  const { api } = useTable();
  const { rowsPerPage } = useLabels();
  const { options, pageSize } = usePageSizes();
  return (
    <div className="flex shrink-0 items-center gap-2">
      {/* Before the first measure, the field also shows on a phone, which has no room for this text.
          The field has the same name. */}
      <span aria-hidden="true" className="hidden @[30rem]:inline">
        {rowsPerPage}
      </span>
      <Select
        aria-label={rowsPerPage}
        size="small"
        // The field grows with its text. The largest width keeps the page buttons in the frame of a
        // phone if the app gives a size a long name.
        className="w-auto max-w-30 min-w-18"
        // The field stands in the frame of the table, so both have the same outline.
        classes={PAGE_SIZE_CLASSES}
        options={options}
        value={pageSize}
        onChange={(_event, size) => {
          if (size != null) api.setPageSize(size);
        }}
      />
    </div>
  );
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

/** Returns the text of the page range, and whether the table does not know the range yet. */
function useRangeText() {
  const { displayedRows } = useLabels();
  const { estimatedRowCount: estimated = null } = useTableProps();
  const { from, to, count, isMissing } = useTableValue(selectPageRange);
  return { text: displayedRows({ from, to, count, estimated }), isMissing };
}

/**
 * Says which rows of all rows the page shows, for example "1–25 of 42". With `isCompact`, it stands
 * at the start of the footer of a phone or of the cards, in at most two lines.
 */
export function RowRangeText({ isCompact }: { isCompact: boolean }) {
  const { text, isMissing } = useRangeText();
  let lineClass = "text-center";
  if (isCompact) {
    const isShort = text.length <= ONE_LINE_LENGTH;
    lineClass = isShort ? "whitespace-nowrap" : "line-clamp-2 text-start";
  }
  return (
    <span
      dir="auto"
      // The hidden text keeps the place, so the buttons beside it do not move.
      className={`${lineClass} tabular-nums ${isMissing ? "invisible" : ""}`}
    >
      {text}
    </span>
  );
}

/**
 * Whether a menu replaces the page-size field, because a phone has no room for the field. A single
 * size leaves nothing to pick.
 */
export function hasPageSizeMenu(table: Table): boolean {
  const { autoPageSize, pageSizeOptions = DEFAULT_PAGE_SIZES } =
    table.store.getProps();
  if (autoPageSize === true || pageSizeOptions.length < 2) return false;
  return isNarrowTable(table);
}

/** The menu of the page sizes. Its button is the text of the range, or an icon without `hasRange`. */
export function PageSizeMenu({ hasRange }: { hasRange: boolean }) {
  const { api } = useTable();
  const { rowsPerPage } = useLabels();
  const { options, pageSize } = usePageSizes();
  const { text, isMissing } = useRangeText();
  let trigger = (
    <IconButton aria-label={rowsPerPage}>
      <KebabIcon />
    </IconButton>
  );
  if (hasRange) {
    trigger = (
      <Button
        aria-label={isMissing ? rowsPerPage : `${rowsPerPage}: ${text}`}
        color="secondary"
        className={RANGE_BUTTON}
        classes={RANGE_BUTTON_CLASSES}
        endIcon={<ChevronDownIcon />}
        focusableWhenDisabled
      >
        <RowRangeText isCompact />
      </Button>
    );
  }
  return (
    <Menu trigger={trigger} disabled={hasRange && isMissing}>
      {options.map(({ value, label }) => (
        <MenuCheckboxItem
          key={value}
          closeOnClick
          checked={value === pageSize}
          onChange={() => api.setPageSize(value)}
        >
          {label}
        </MenuCheckboxItem>
      ))}
    </Menu>
  );
}

/** The buttons to the page before and to the next one. */
export function PageButtons() {
  const table = useTable();
  const { previousPage, nextPage } = useLabels();
  // Only these buttons scroll. A page that the app sets leaves the view where it is.
  const goToPage = (nextIndex: number) => {
    table.api.setPage(nextIndex);
    scrollToPageStart(table);
  };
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
        onClick={() => goToPage(page - 1)}
      >
        <ChevronLeftIcon className="rtl:-scale-x-100" />
      </IconButton>
      <IconButton
        aria-label={nextPage}
        focusableWhenDisabled
        disabled={isLastPage}
        onClick={() => goToPage(page + 1)}
      >
        <ChevronRightIcon className="rtl:-scale-x-100" />
      </IconButton>
    </div>
  );
}
