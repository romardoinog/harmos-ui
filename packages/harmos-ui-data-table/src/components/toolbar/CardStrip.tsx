import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import CardSortButton from "./CardSortButton";
import { CardSelectAll } from "./CardToolbar";
import ColumnsPanelTrigger from "./ColumnsPanelTrigger";
import FilterPanelTrigger from "./FilterPanelTrigger";
import useActiveRules from "./use-active-rules";

/** Whether cards show without the default toolbar, which has the same buttons. */
function needsStrip(table: Table): boolean {
  const { showToolbar, slots, listView } = table.store.getProps();
  if (listView === true || !showsCards(table)) return false;
  return showToolbar !== true || slots?.toolbar != null;
}

/** The filter button while a rule hides rows, so a person sees why and can change it. */
function ActiveFilters() {
  const { length: count } = useActiveRules();
  // The panel stands at this button, so the button stays while a person removes the last rule.
  const isOpen = useTableValue(
    ({ store }) => store.getState().openPanel === "filters",
  );
  return count > 0 || isOpen ? <FilterPanelTrigger /> : null;
}

/**
 * The row above cards without the default toolbar. Cards have no titles, so this row holds the
 * checkbox for all rows and the sort. Without any toolbar, it also holds the columns and the filters.
 */
export default function CardStrip() {
  const isShown = useTableValue(needsStrip);
  const hasToolbar = useTableValue(
    ({ store }) => store.getProps().showToolbar === true,
  );
  if (!isShown) return null;
  return (
    <div
      data-toolbar-group=""
      // Each part can draw nothing, and an empty row takes no space. Without a checkbox, the first
      // icon stands close to the line of the cards. The row has no gap, so the margin of the checkbox
      // keeps its whole tap area of 12px around the box free.
      className="flex min-h-14 items-center border-b border-line px-(--edge-padding) py-2 empty:hidden print:hidden [&>:first-child:not([role=checkbox])]:-ms-(--edge-shift) [&>[role=checkbox]]:me-3"
    >
      <CardSelectAll />
      {hasToolbar ? null : (
        <>
          <ColumnsPanelTrigger />
          <ActiveFilters />
        </>
      )}
      <CardSortButton />
    </div>
  );
}
