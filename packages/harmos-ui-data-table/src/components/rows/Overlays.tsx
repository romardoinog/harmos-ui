import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useEffectEvent,
} from "react";
import Button from "@romardoinog/harmos-ui/Button";
import LinearProgress from "@romardoinog/harmos-ui/LinearProgress";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isTableLoading from "../../core/utils/is-table-loading";
import showsCards from "../../core/utils/shows-cards";
import { getPinnedEndSpace } from "../../features/row-layout/utils/edge-spaces";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { type DataTableSlots } from "../../types/props";
import { hasShownColumn } from "../grid/control-columns";
import { useHeadSizes } from "../grid/head-sizes";
import { selectFilterCounts } from "../header/column-marks";
import isPanelDisabled from "../panels/is-panel-disabled";
import joinClasses from "../shell/join-classes";
import { useAnnounce, useSlots } from "../shell/shell-context";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import LoadError from "./LoadError";
import LoadingOverlay, { getRowHeight } from "./LoadingOverlay";
import TableMessage from "./TableMessage";

type EmptyState = "noColumns" | "emptyPivot" | "noRows" | "noResults";
type OverlayName = "loading" | "loadingNext" | "error" | EmptyState;

const SLOT_NAMES = {
  loading: "loadingOverlay",
  loadingNext: null,
  error: null,
  noColumns: "noColumnsOverlay",
  emptyPivot: "emptyPivotOverlay",
  noRows: "noRowsOverlay",
  noResults: "noResultsOverlay",
} as const satisfies Record<OverlayName, keyof DataTableSlots | null>;

/**
 * The wheel, a finger and the scroll bar reach the grid below, so a person can still see the other
 * columns. A content with a button takes the pointer back. `overflow-clip` cuts like `hidden`, but
 * lets the circle inside stick to the view.
 */
const COVER_CLASS =
  "pointer-events-none absolute inset-x-0 bottom-0 grid grid-rows-[minmax(0,1fr)] overflow-clip *:min-h-0";

/** Pixels for a `TableMessage` with one line of text and a small button, with the padding around it. */
const PICTURE_SPACE = 208;

/** Whether a filter can be the reason for no rows. A server sends only the rows that pass. */
function hasFilter(table: Table) {
  if (table.selectors.rowTree().nodes.size > 1) return true;
  const { quickFilterValues = [] } = table.api.getFilterModel();
  if (quickFilterValues.length > 0) return true;
  // `isEmpty` counts without a value. A rule that still waits for its value does not.
  return selectFilterCounts(table).size > 0;
}

/** Returns what the table says instead of its rows, or on top of them. Null if nothing. */
function getOverlayName(table: Table): OverlayName | null {
  const { api, selectors, store } = table;
  if (isTableLoading(table)) return "loading";
  const { branchErrors, loadingBranches, serverBranches } = store.getState();
  if (branchErrors.has(ROOT_ROW_ID)) return "error";
  // With a known number of rows, skeletons stand at the end of the list.
  const isEndOpen = serverBranches?.get(ROOT_ROW_ID)?.rowCount === -1;
  if (isEndOpen && loadingBranches.has(ROOT_ROW_ID)) return "loadingNext";
  // Without a field for the rows, a pivot has no lines.
  if (api.isPivotActive() && api.getRowGroupingModel().length === 0) {
    return "emptyPivot";
  }
  if (!hasShownColumn(table)) return "noColumns";
  if (selectors.pageRowIds().length > 0) return null;
  return hasFilter(table) ? "noResults" : "noRows";
}

/** A line at the end of a list that loads its next rows. */
function NextRowsProgress() {
  const { loading } = useLabels();
  return (
    <div className="absolute inset-x-0 bottom-0">
      <LinearProgress aria-label={loading} className="w-full" />
    </div>
  );
}

interface EmptyTextProps {
  name: EmptyState;
  hidePicture: boolean;
}

/** Says why no rows show, also to a screen reader. */
function EmptyText({ name, hidePicture }: EmptyTextProps) {
  const { api } = useTable();
  const labels = useLabels();
  const announce = useAnnounce();
  const canShowColumns = useTableValue(
    (table) => !isPanelDisabled(table, "columns"),
  );
  const text = labels[name];
  // `announce` is a new function after each change of the look, which must not repeat the text.
  const announceText = useEffectEvent(announce);
  useEffect(() => announceText(text), [text]);
  return (
    <TableMessage text={text} hidePicture={hidePicture}>
      {name === "noColumns" && canShowColumns ? (
        <Button
          variant="outlined"
          size="small"
          onClick={() => api.showPanel("columns")}
        >
          {labels.showColumns}
        </Button>
      ) : null}
    </TableMessage>
  );
}

/** Returns the distance of the rows from the top of the table: the titles and the pinned rows. */
function useRowsTop(hasRows: boolean): number {
  const { totalHeight } = useHeadSizes();
  const isCards = useTableValue(showsCards);
  const rowHeight = useTableValue(getRowHeight);
  const pinnedEndSpace = useTableValue(getPinnedEndSpace);
  const pinnedCount = useTableValue(({ store }) => {
    const { top = [], bottom = [] } = store.getProps().pinnedRows ?? {};
    return top.length + bottom.length;
  });
  // `placeBelowCardTitles` measures the header filters above the cards.
  if (isCards) return 0;
  if (hasRows) return totalHeight;
  return totalHeight + pinnedCount * rowHeight + pinnedEndSpace;
}

/**
 * Whether the place below the titles is too low for the picture, one line of text and a button. Without a
 * `height`, the table grows with its content. A place of 0 pixels is not measured yet.
 */
function useIsTooLow(top: number, isCover: boolean): boolean {
  const { totalHeight } = useHeadSizes();
  return useTableValue(({ elements, store }) => {
    // Without a cover, the message takes its space from the scroll area. The box around both keeps
    // its height, so the picture cannot change the answer.
    const place = isCover
      ? store.getState().viewportHeight
      : (elements.viewport?.parentElement?.clientHeight ?? 0);
    if (store.getProps().height == null || place === 0) return false;
    return place - (isCover ? top : totalHeight) < PICTURE_SPACE;
  });
}

/**
 * Moves the cover of the cards below the header filters, which have no fixed height and can scroll
 * away. Each filter has the role of a column title. Without filters, the cover starts at the top.
 */
function placeBelowCardTitles(cover: HTMLDivElement | null) {
  const frame = cover?.parentElement ?? null;
  const title = frame?.querySelector('[role="columnheader"]') ?? null;
  const head = title?.closest('[role="rowgroup"]') ?? null;
  if (cover == null || frame == null || head == null) return;
  const { bottom } = head.getBoundingClientRect();
  const top = Math.max(0, bottom - frame.getBoundingClientRect().top);
  cover.style.top = `${top}px`;
}

/** What stands in place of the rows while they load, or if there are none. */
export default function Overlays() {
  const slot = useSlots();
  const { slots, height } = useTableProps();
  const name = useTableValue(getOverlayName);
  const isCards = useTableValue(showsCards);
  const hasRows = useTableValue(
    ({ selectors }) => selectors.pageRowIds().length > 0,
  );
  const top = useRowsTop(hasRows);
  // With a `height`, the grid fills it also without rows, and the text covers its empty part.
  const isCover = hasRows
    ? name !== "error"
    : height != null && name !== "noColumns" && !isCards;
  const hidePicture = useIsTooLow(top, isCover);
  if (name == null) return null;
  if (name === "loadingNext") return <NextRowsProgress />;

  const slotName = SLOT_NAMES[name];
  const Own: ComponentType | null =
    slotName == null ? null : (slots?.[slotName] ?? null);
  let content: ReactNode = null;
  if (name === "error") {
    content = <LoadError hasRows={hasRows} hidePicture={hidePicture} />;
  } else if (name !== "loading") {
    // Without a `height`, the rows keep their place, which can be longer than the screen. The text
    // then stands at its top and follows the scroll of the page.
    const isInLongTable = hasRows && height == null;
    content = (
      <div
        className={joinClasses(
          `${slot.empty} *:pointer-events-auto`,
          isInLongTable ? "sticky top-0 self-start" : null,
        )}
      >
        {Own == null ? (
          <EmptyText name={name} hidePicture={hidePicture} />
        ) : (
          <Own />
        )}
      </div>
    );
  } else if (Own == null) {
    content = <LoadingOverlay hasRows={hasRows} />;
  } else {
    content = (
      <div className="contents *:pointer-events-auto">
        <Own />
      </div>
    );
  }
  return (
    // This box also stands around a content that covers nothing. Without it, a change of the layout
    // would mount `EmptyText` again, and a screen reader would say the text twice.
    <div
      ref={isCover && isCards ? placeBelowCardTitles : null}
      className={isCover ? COVER_CLASS : "contents"}
      style={isCover ? { top } : undefined}
    >
      {content}
    </div>
  );
}
