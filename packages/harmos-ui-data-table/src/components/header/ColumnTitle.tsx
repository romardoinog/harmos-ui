import { type ReactElement } from "react";
import { TableSortLabel } from "@romardoinog/harmos-ui/Table";
import Tooltip from "@romardoinog/harmos-ui/Tooltip";

import { useTable, useTableValue } from "../../core/table-context";
import { type ColumnAlign } from "../../features/columns/types";
import { TEXT_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { type SortDirection } from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { type ColumnState } from "../../types/column";
import getColumnTitle from "../grid/get-column-title";
import { useIsTabStop } from "../grid/use-focus-target";
import useLabels from "../shell/use-labels";
import { selectAggregationMarks } from "./column-marks";
import getAggregationLabel from "./get-aggregation-label";

import { ArrowUpIcon } from "@romardoinog/harmos-ui/icons";

const ITEMS_ALIGN = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
} as const satisfies Record<ColumnAlign, string>;

/** The side of the arrow and of the sort number. The text itself lines up with the values. */
const MARKS_SIDE = {
  start: "",
  // The empty box has the width of the arrow, so the text stays in the middle. It goes with the arrow.
  center:
    "before:w-[1em] before:shrink-[99999] not-data-active:before:[display:var(--idle-arrow,block)]",
  end: "flex-row-reverse",
} as const satisfies Record<ColumnAlign, string>;

/**
 * Moves the sort number away from the focus ring, which reaches 4px out of the button before it.
 * Without the focus, the number stands right beside the arrow.
 */
const POSITION_SHIFT = {
  start: "[:has(:focus-visible)+&]:start-1",
  center: "[:has(:focus-visible)+&]:start-1",
  end: "[:has(:focus-visible)+&]:end-1",
} as const satisfies Record<ColumnAlign, string>;

const HIDDEN_ICON = { icon: "hidden" };

/**
 * The arrow of an unsorted column is invisible, so it gives its place to a long title. With a
 * smaller number, the text would lose a part of a pixel too, and end with three dots. On hover and
 * focus it shows faintly, at 25%, so it does not look like the full arrow of a sorted column. A narrow
 * title sets `--idle-arrow` to `none`, because the gap before the arrow never shrinks.
 */
const IDLE_ICON = {
  icon: "min-w-0 shrink-[99999] [display:var(--idle-arrow,block)] group-hover/sort:opacity-25 group-focus-visible/sort:opacity-25",
};

/** The name of the function whose result the column shows, under its title. */
function AggregationName({ field }: { field: string }) {
  const labels = useLabels();
  const mark = useTableValue((table) =>
    selectAggregationMarks(table).get(field),
  );
  if (mark == null) return null;
  return (
    <span className="max-w-full truncate text-[0.6875rem]/none font-normal text-accent">
      {getAggregationLabel(mark.functionName, mark.definition, labels)}
    </span>
  );
}

/** The place of a column among the sorted ones. One sorted column needs no number. */
function SortPosition({ field, align }: { field: string; align: ColumnAlign }) {
  const { sortPosition } = useLabels();
  const position = useTableValue(({ api }) => {
    const items = api.getSortModel();
    if (items.length < 2) return 0;
    return items.findIndex((item) => item.field === field) + 1;
  });
  if (position === 0) return null;
  return (
    <span
      className={`relative shrink-0 text-[0.6875rem] text-ink tabular-nums ${POSITION_SHIFT[align]}`}
    >
      <span aria-hidden="true">{position}</span>
      <span className="sr-only">{sortPosition(position)}</span>
    </span>
  );
}

interface TitleTextProps {
  column: ColumnState;
  /** Whether the text is the button that sorts, with its own arrow. */
  isButton: boolean;
  direction: SortDirection | null;
  align: ColumnAlign;
}

/** The text of the title with its description in a tooltip. */
function TitleText({ column, isButton, direction, align }: TitleTextProps) {
  const { api } = useTable();
  const { field, description = null, renderHeader } = column;
  const text = useTableValue((table) => getColumnTitle(table, column));
  const isTabStop = useIsTabStop({ kind: "header", field });
  const tabIndex = isTabStop ? 0 : -1;

  const textMark = description == null ? { [TEXT_ATTRIBUTE]: "" } : null;

  let title: ReactElement;
  if (isButton) {
    const hasIcon = column.hideSortIcons !== true;
    const idleClasses = hasIcon && direction == null ? IDLE_ICON : undefined;
    title = (
      <TableSortLabel
        active={direction != null}
        direction={direction ?? "asc"}
        tabIndex={tabIndex}
        // The whole cell sorts, so the text needs no height of its own. Its focus ring lies over the
        // background of the menu button, which stands close beside it.
        className={`focus-visible:relative focus-visible:z-1 pointer-coarse:min-h-0 ${hasIcon ? MARKS_SIDE[align] : ""}`}
        classes={hasIcon ? idleClasses : HIDDEN_ICON}
      >
        <span {...textMark} className="block truncate">
          {text}
        </span>
      </TableSortLabel>
    );
  } else {
    // Without a name, the tooltip would name the content of the app with the description.
    const needsName = renderHeader != null && description != null;
    title = (
      <span
        {...(needsName ? { role: "group", "aria-label": text } : null)}
        {...(renderHeader == null ? textMark : null)}
        className="min-w-0 truncate"
        // Only a text with a tooltip needs the focus. Without it, the cell takes the focus.
        tabIndex={description == null ? undefined : tabIndex}
      >
        {renderHeader?.({ field, colDef: column, api }) ?? text}
      </span>
    );
  }
  if (description == null) return title;
  return <Tooltip title={description}>{title}</Tooltip>;
}

/** The title of a column with the mark of its sort, and the name of its aggregation below. */
export default function ColumnTitle({
  column,
  titleId,
  align,
}: {
  column: ColumnState;
  titleId: string;
  align: ColumnAlign;
}) {
  const { field, renderHeader, hideSortIcons = false } = column;
  const isSortable = useTableValue((table) => canPersonSort(table, field));
  const direction = useTableValue((table) => {
    const items = table.api.getSortModel();
    return items.find((item) => item.field === field)?.sort ?? null;
  });
  // The title of the app can hold a button of its own, which cannot stand in another one.
  const isButton = isSortable && renderHeader == null;
  const needsArrow = !isButton && direction != null && !hideSortIcons;
  return (
    <div
      className={`flex min-w-0 flex-col justify-center gap-0.5 ${ITEMS_ALIGN[align]}`}
    >
      <div
        // With the name of an aggregation below it, the lower line fits in a compact title too. The
        // arrow brings the space to the text, so the sort number stands right beside the arrow.
        className={`flex max-w-full min-w-0 items-center not-last:leading-4 ${align === "end" ? "flex-row-reverse" : ""}`}
      >
        {/* `contents` gives the id to the text alone and changes no layout. */}
        <span id={titleId} className="contents">
          <TitleText
            column={column}
            isButton={isButton}
            direction={direction}
            align={align}
          />
        </span>
        {needsArrow ? (
          <ArrowUpIcon
            className={`shrink-0 text-ink ${align === "end" ? "me-1" : "ms-1"} ${direction === "desc" ? "rotate-180" : ""}`}
          />
        ) : null}
        {hideSortIcons ? null : <SortPosition field={field} align={align} />}
      </div>
      <AggregationName field={field} />
    </div>
  );
}
