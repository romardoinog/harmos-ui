import { type ComponentProps, useId } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import IconButton from "./IconButton";
import Select from "./Select";

import { ChevronLeftIcon, ChevronRightIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-sm text-muted",
    pageSize: "flex items-center gap-2",
    range: "whitespace-nowrap tabular-nums",
    actions: "flex",
  },
});

/** The props of `TablePagination`. */
export interface TablePaginationProps
  extends Styled<
    Omit<ComponentProps<"div">, "children">,
    "root" | "pageSize" | "range" | "actions"
  > {
  /** The number of rows on all pages. */
  count: number;
  /** The page, from 0. */
  page: number;
  rowsPerPage: number;
  rowsPerPageOptions?: ReadonlyArray<number>;
  /** The text in front of the list of page sizes. It is "Rows per page" by default. */
  labelRowsPerPage?: string;
  /**
   * The name of the button that goes back, for a screen reader. It is "Previous page" by
   * default.
   */
  previousLabel?: string;
  /** The name of the button that goes on, for a screen reader. It is "Next page" by default. */
  nextLabel?: string;
  /** The text of the shown rows, for example `"1–25 of 42"`. */
  labelDisplayedRows?: (range: {
    from: number;
    to: number;
    count: number;
  }) => string;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
}

function getRangeText(range: { from: number; to: number; count: number }) {
  return `${range.from}–${range.to} of ${range.count}`;
}

/** The footer of a table: the page size, the shown rows and the page buttons. */
export default function TablePagination(inProps: TablePaginationProps) {
  const {
    count,
    page,
    rowsPerPage,
    rowsPerPageOptions = [10, 25, 50, 100],
    labelRowsPerPage = "Rows per page",
    previousLabel = "Previous page",
    nextLabel = "Next page",
    labelDisplayedRows = getRangeText,
    onPageChange,
    onRowsPerPageChange,
    className,
    classes,
    ...props
  } = useThemeProps("TablePagination", inProps);
  const slot = useSlotClasses(
    "TablePagination",
    styles,
    { className, classes },
    {},
  );
  const first = page * rowsPerPage;
  const to = Math.min(first + rowsPerPage, count);
  const from = count === 0 ? 0 : first + 1;
  return (
    <div {...props} className={slot.root}>
      <PageSizeField
        className={slot.pageSize}
        label={labelRowsPerPage}
        options={rowsPerPageOptions}
        value={rowsPerPage}
        onChange={onRowsPerPageChange}
      />
      <span className={slot.range}>
        {labelDisplayedRows({ from, to, count })}
      </span>
      <div className={slot.actions}>
        <IconButton
          aria-label={previousLabel}
          disabled={page === 0}
          // The button keeps the focus on the first page, where a press disables it.
          focusableWhenDisabled
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon className="rtl:-scale-x-100" />
        </IconButton>
        <IconButton
          aria-label={nextLabel}
          disabled={to >= count}
          focusableWhenDisabled
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRightIcon className="rtl:-scale-x-100" />
        </IconButton>
      </div>
    </div>
  );
}

/** The page size part of `TablePagination`: its label and its select. */
function PageSizeField({
  className,
  label,
  options,
  value,
  onChange,
}: {
  className: string;
  label: string;
  options: ReadonlyArray<number>;
  value: number;
  onChange: (rowsPerPage: number) => void;
}) {
  const labelId = useId();
  return (
    <div className={className}>
      <span id={labelId} aria-hidden="true">
        {label}
      </span>
      <Select
        aria-label={label}
        size="small"
        className="w-20"
        options={options.map((size) => ({ value: size, label: String(size) }))}
        value={value}
        onChange={(_, size) => {
          if (size != null) onChange(size);
        }}
      />
    </div>
  );
}
