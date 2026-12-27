import {
  type KeyboardEvent,
  type MouseEvent,
  memo,
  useId,
  useRef,
} from "react";
import Checkbox from "@romardoinog/harmos-ui/Checkbox";

import { type TableDomEvent } from "../../core/create-events";
import { CHECK_FIELD, DETAIL_FIELD, REORDER_FIELD } from "../../core/fields";
import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isTitleDrawn from "../../core/utils/is-title-drawn";
import { type PinnedSide } from "../../features/columns/types";
import { HEADER_FIELD_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { selectSelectAllState } from "../../features/selection/utils/select-all-rows";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import { type ColumnState } from "../../types/column";
import { type DataTableLabels } from "../../types/labels";
import ColumnHeader from "../header/ColumnHeader";
import joinClasses from "../shell/join-classes";
import { useSlots } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import { getPlaceStyle } from "./column-places";
import { isControlColumn } from "./control-columns";
import { isFromPortal } from "./use-cell-events";
import useFocusTarget, { useIsTabStop } from "./use-focus-target";

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

function getAriaSort(table: Table, field: string) {
  const items = table.api.getSortModel();
  const item = items.find((sorted) => sorted.field === field) ?? null;
  if (item != null) return ARIA_SORT[item.sort];
  return canPersonSort(table, field) ? "none" : undefined;
}

/** The checkbox in the title. The features select the rows after the `headerClick` around it. */
function SelectAllBox() {
  const { selectAllRows, unselectAllRows } = useLabels();
  const state = useTableValue(selectSelectAllState);
  const isTabStop = useIsTabStop({ kind: "header", field: CHECK_FIELD });
  const isSingle = useTableValue(
    ({ store }) => store.getProps().disableMultipleRowSelection === true,
  );
  if (isSingle) return null;
  return (
    <Checkbox
      aria-label={state === "all" ? unselectAllRows : selectAllRows}
      checked={state === "all"}
      indeterminate={state === "some"}
      tabIndex={isTabStop ? 0 : -1}
      size="small"
    />
  );
}

/** Returns the name of a column that shows no title. Null for every other column. */
function getControlName(field: string, labels: DataTableLabels) {
  if (field === CHECK_FIELD) return labels.selectionColumn;
  if (field === DETAIL_FIELD) return labels.detailColumn;
  return field === REORDER_FIELD ? labels.reorderColumn : null;
}

function getOwnClass({ api }: Table, colDef: ColumnState) {
  const { field, headerClassName } = colDef;
  if (typeof headerClassName !== "function") return headerClassName;
  return headerClassName({ field, colDef, api });
}

/** Returns the handlers of a title. They send the browser events to the features. */
function getHeaderEvents({ events }: Table, field: string) {
  return {
    onClick(event: MouseEvent & TableDomEvent) {
      if (isFromPortal(event)) return;
      events.publish("headerClick", { field, event }, event);
    },
    onDoubleClick(event: MouseEvent & TableDomEvent) {
      if (isFromPortal(event)) return;
      events.publish("headerDoubleClick", { field, event }, event);
    },
    onKeyDown(event: KeyboardEvent & TableDomEvent) {
      if (isFromPortal(event)) return;
      events.publish("headerKeyDown", { field, event }, event);
    },
  };
}

interface HeaderCellProps {
  field: string;
  /** The index among the shown columns, from 0. */
  index: number;
  width: number;
  side: PinnedSide | null;
  inset: number;
  isCard: boolean;
}

/** The cell of one title with its place, its events and its focus. `ColumnHeader` fills it. */
function HeaderCell({ field, index, isCard, ...place }: HeaderCellProps) {
  const table = useTable();
  const slot = useSlots();
  const labels = useLabels();
  const colDef = useTableValue(({ api }) => api.getColumn(field));
  const ariaSort = useTableValue((source) => getAriaSort(source, field));
  const titleId = useId();
  const ref = useRef<HTMLDivElement | null>(null);
  const target = { kind: "header", field } as const;
  const handleFocus = useFocusTarget(ref, target);
  if (colDef == null || !isTitleDrawn(table, target)) return null;

  const isControl = isControlColumn(colDef);
  return (
    <div
      ref={ref}
      role="columnheader"
      tabIndex={-1}
      {...{ [HEADER_FIELD_ATTRIBUTE]: field }}
      aria-colindex={index + 1}
      aria-sort={ariaSort}
      aria-label={getControlName(field, labels) ?? undefined}
      // The menu button, the badges and the resize handle inside are no part of the name.
      aria-labelledby={isControl ? undefined : titleId}
      data-align={isCard ? undefined : colDef.headerAlign}
      data-control={isControl || undefined}
      data-pinned={isCard ? undefined : (place.side ?? undefined)}
      className={joinClasses(slot.headCell, getOwnClass(table, colDef))}
      style={isCard ? undefined : getPlaceStyle(place)}
      onFocus={handleFocus}
      {...getHeaderEvents(table, field)}
    >
      {field === CHECK_FIELD ? <SelectAllBox /> : null}
      {isControl ? null : <ColumnHeader field={field} titleId={titleId} />}
    </div>
  );
}

export default memo(HeaderCell);
