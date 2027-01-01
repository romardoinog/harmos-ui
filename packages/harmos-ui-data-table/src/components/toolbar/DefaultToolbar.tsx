import { type ReactNode } from "react";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import isNarrowTable from "../../core/utils/is-narrow-table";
import showsCards from "../../core/utils/shows-cards";
import { CARD_LAYOUT_WIDTH } from "../../features/row-layout/constants";
import CardSortButton from "./CardSortButton";
import { getCardToolbarParts } from "./CardToolbar";
import ColumnsPanelTrigger from "./ColumnsPanelTrigger";
import ComputedColumnsPanelTrigger from "./ComputedColumnsPanelTrigger";
import DensityMenu from "./DensityMenu";
import ExportMenu from "./ExportMenu";
import FilterPanelTrigger from "./FilterPanelTrigger";
import { hasHistory } from "./MoreActions";
import PivotPanelTrigger from "./PivotPanelTrigger";
import QuickFilter from "./QuickFilter";
import RedoButton from "./RedoButton";
import Toolbar from "./Toolbar";
import ToolbarSummary from "./ToolbarSummary";
import UndoButton from "./UndoButton";

/**
 * Buttons that belong together. Each trigger can draw nothing, and an empty group takes no gap. The
 * line before a group stands in the middle of the gap and takes no room. It has a colour only after
 * a group with buttons.
 */
const GROUP =
  "relative flex flex-wrap items-center empty:hidden before:absolute before:inset-y-0 before:-start-[4.5px] before:my-auto before:h-4.5 before:w-px [:not(:empty)~&]:before:bg-line";

/**
 * Whether the actions stand in a row under the search. The limit is the one of the `@max-2xl` classes
 * below. The width is 0 before the first measure.
 */
function hasActionsBelow({ store }: Table): boolean {
  const { viewportWidth } = store.getState();
  return viewportWidth > 0 && viewportWidth < CARD_LAYOUT_WIDTH;
}

/**
 * Whether the toolbar is the row that never wraps. Cards need it at every width. The list view has no
 * titles either, and it needs the row where the full toolbar would take several lines.
 */
export function hasCompactRow(table: Table): boolean {
  if (showsCards(table)) return true;
  return table.store.getProps().listView === true && hasActionsBelow(table);
}

/** What `getTableToolbarParts` needs to know. */
interface TableToolbarInput {
  /** The `toolbarActions` of the app. Null shows none. */
  actions: ReactNode;
  isBelow: boolean;
  isHistoryShown: boolean;
  search: ReactNode;
}

/** Returns the parts of the toolbar above a table with columns and above a wide list view. */
function getTableToolbarParts({
  actions,
  isBelow,
  isHistoryShown,
  search,
}: TableToolbarInput): ReadonlyArray<ReactNode> {
  const summary = <ToolbarSummary key="summary" />;
  const actionsRow =
    actions == null ? null : (
      <div
        key="actions"
        // Before the first measure, the elements have the order of a wide table, so a narrow one
        // needs `order-last` until then.
        className="flex flex-wrap items-center gap-1.5 @max-2xl:order-last @max-2xl:w-full"
      >
        {actions}
      </div>
    );
  const buttons = (
    <div
      key="buttons"
      data-toolbar-group=""
      // The margin puts the first icon close to the line of the cells below. `flex-1` takes only
      // the room beside the search, so in a narrow table the groups wrap there and the search stays
      // beside them. The app can turn off every button, and the empty box would still take a gap.
      className="-ms-(--edge-shift) inline-flex min-h-8 flex-wrap items-center gap-2 not-has-[button]:hidden @max-2xl:flex-1 pointer-coarse:min-h-11 print:hidden @max-5xl:pointer-coarse:flex-1"
    >
      <div className={GROUP}>
        <ColumnsPanelTrigger />
        <FilterPanelTrigger />
        <CardSortButton />
        <PivotPanelTrigger />
        <ComputedColumnsPanelTrigger />
      </div>
      <div className={GROUP}>
        <DensityMenu />
        <ExportMenu />
      </div>
      {isHistoryShown ? (
        <div className={GROUP}>
          <UndoButton />
          <RedoButton />
        </div>
      ) : null}
    </div>
  );
  // The Tab key and the arrow keys follow the order of the elements.
  return isBelow
    ? [buttons, summary, search, actionsRow]
    : [buttons, actionsRow, summary, search];
}

/**
 * The toolbar of a table without a `toolbar` slot. Each part checks if the app allows it. One
 * `Toolbar` holds the parts of both layouts, and the search has the same key in both. React then
 * moves the search and does not build it again, so an open search stays open when the table changes
 * between cards and columns.
 */
export default function DefaultToolbar() {
  const isCompact = useTableValue(hasCompactRow);
  const isBelow = useTableValue(hasActionsBelow);
  const isNarrow = useTableValue(isNarrowTable);
  const isHistoryShown = useTableValue(hasHistory);
  const actions = useTableValue(
    ({ store }) => store.getProps().toolbarActions ?? null,
  );
  const search = <QuickFilter key="search" />;
  return (
    <Toolbar className={isCompact ? "flex-nowrap" : undefined}>
      {isCompact
        ? getCardToolbarParts({ actions, isNarrow, search })
        : getTableToolbarParts({ actions, isBelow, isHistoryShown, search })}
    </Toolbar>
  );
}
