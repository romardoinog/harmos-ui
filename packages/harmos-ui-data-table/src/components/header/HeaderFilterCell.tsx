import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";

import { type TableDomEvent } from "../../core/create-events";
import { useTable, useTableValue } from "../../core/table-context";
import isTitleDrawn, { hasFilterField } from "../../core/utils/is-title-drawn";
import { type PinnedSide } from "../../features/columns/types";
import { getPlaceStyle } from "../grid/column-places";
import { isFromPortal } from "../grid/use-cell-events";
import useFocusTarget from "../grid/use-focus-target";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import HeaderFilterControls, {
  FILTER_CONTROL,
  FILTER_FIELD,
} from "./HeaderFilterControls";
import useHeaderFilter from "./use-header-filter";

/** A filter field is wider than a title. At the edges it gets the same added space as the cells. */
const TABLE_CLASS = "px-2 py-1 first:ps-2.5 last:pe-2.5";

/**
 * A filter above the cards is a medium field with 12px at both ends. The button of the operator is
 * wide enough for a finger, so its empty end reaches under the start of the value.
 */
const CARD_CLASS = [
  "min-w-0 flex-col items-stretch gap-1 [--field-inset:0.75rem]",
  "[&>div]:min-h-10.5 pointer-coarse:[&>div]:min-h-11 [&>div>button]:min-w-10",
  "[&>div>button:has(+div)]:justify-start [&>div>button:has(+div)]:ps-3 [&>div>button:has(+div)]:pe-1",
  // The name of an operator is cut before a short value is.
  "[&>div>button:has(+div:not(:empty))]:max-w-9/25 [&>div>button:has(+div):has(>svg)]:-me-1.5",
].join(" ");

/** Focuses the control of a filter with a key that opens it or that starts to type. */
function enterControl(cell: HTMLElement, event: KeyboardEvent) {
  const field = cell.querySelector<HTMLElement>(FILTER_FIELD);
  const isOpenKey = event.key === "Enter" || event.key === "F2";
  if (isOpenKey) {
    const control = field ?? cell.querySelector<HTMLElement>(FILTER_CONTROL);
    // Without this, the Enter key would also click a button that has the focus now.
    event.preventDefault();
    control?.focus();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // The browser types the character into the field that has the focus after this event.
  if (event.key.length === 1) field?.focus();
}

/** Goes into the field, back out of it, or to the operators, if the table did not use the key. */
function handleFilterKey(
  event: KeyboardEvent<HTMLElement> & TableDomEvent,
  openOperators: () => void,
) {
  if (event.defaultTablePrevented === true || event.isDefaultPrevented()) {
    return;
  }
  const { currentTarget: cell, target } = event;
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    openOperators();
  } else if (target === cell) {
    enterControl(cell, event);
  } else if (event.key === "Escape" && target instanceof HTMLElement) {
    // An open list closes first.
    if (target.getAttribute("aria-expanded") === "true") return;
    // The key ends the composition of an input method, for example of Japanese.
    if (event.nativeEvent.isComposing) return;
    event.stopPropagation();
    cell.focus();
  }
}

interface HeaderFilterCellProps {
  field: string;
  /** The index among the shown columns, from 0. */
  index: number;
  width: number;
  side: PinnedSide | null;
  inset: number;
  isCard: boolean;
}

/** The cell with the filter of one column. It is empty for a column without a filter. */
export default function HeaderFilterCell({
  field,
  index,
  isCard,
  ...place
}: HeaderFilterCellProps) {
  const table = useTable();
  const { api, events } = table;
  const slot = useSlots();
  const { headerFilter } = useLabels();
  const column = useTableValue((source) => source.api.getColumn(field));
  const filter = useHeaderFilter(field);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const target = { kind: "headerFilter", field } as const;
  const handleFocus = useFocusTarget(ref, target);
  if (column == null || !isTitleDrawn(table, target)) return null;

  const { operator, operators } = filter;
  let content: ReactNode = null;
  if (column.renderHeaderFilter != null) {
    content = column.renderHeaderFilter({ field, colDef: column, api });
  } else if (operator != null && hasFilterField(table, column)) {
    content = (
      <HeaderFilterControls
        column={column}
        operator={operator}
        filter={filter}
        isMenuOpen={isMenuOpen}
        onMenuChange={setIsMenuOpen}
      />
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement> & TableDomEvent) {
    if (isFromPortal(event)) return;
    events.publish("headerFilterKeyDown", { field, event }, event);
    handleFilterKey(event, () => setIsMenuOpen(operators.length > 1));
  }
  return (
    <div
      ref={ref}
      role="columnheader"
      tabIndex={-1}
      data-header-filter={field}
      aria-colindex={index + 1}
      aria-label={content == null ? undefined : headerFilter(column.headerName)}
      data-pinned={isCard ? undefined : (place.side ?? undefined)}
      className={joinClasses(slot.headCell, isCard ? CARD_CLASS : TABLE_CLASS)}
      style={isCard ? undefined : getPlaceStyle(place)}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
    >
      {isCard ? <span className="truncate">{column.headerName}</span> : null}
      {content}
    </div>
  );
}
