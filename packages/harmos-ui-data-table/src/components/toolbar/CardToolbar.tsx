import { type ReactNode } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import hasCheckboxSelection from "../../features/selection/utils/has-checkbox-selection";
import {
  getAllRowsSelection,
  selectSelectAllState,
} from "../../features/selection/utils/select-all-rows";
import SelectAllBox from "../selection/SelectAllBox";
import CardSortButton from "./CardSortButton";
import ColumnsPanelTrigger from "./ColumnsPanelTrigger";
import FilterPanelTrigger from "./FilterPanelTrigger";
import MoreActions from "./MoreActions";
import { useToolbarItem } from "./toolbar-context";

function canSelectAll({ store }: Table): boolean {
  const props = store.getProps();
  if (props.disableMultipleRowSelection === true) return false;
  // A row of the list view has no checkbox, so one for all rows would stand alone.
  if (props.listView === true) return false;
  return hasCheckboxSelection(props);
}

function SelectAllItem() {
  const table = useTable();
  const item = useToolbarItem();

  function toggleAll() {
    const { checkboxSelectionVisibleOnly } = table.store.getProps();
    const isSelected = selectSelectAllState(table) !== "all";
    const isPageOnly = checkboxSelectionVisibleOnly === true;
    // The event `headerClick` would also select the rows, but it moves the focus into the grid.
    table.api.setRowSelectionModel(
      getAllRowsSelection(table, isSelected, isPageOnly),
    );
  }

  return (
    <SelectAllBox
      {...item}
      // The checkbox reacts to a tap 12px outside of its box. The margin and the gap of the toolbar
      // keep the next button out of there. The copy of the toolbar in a print shows no controls.
      className="me-1 print:hidden"
      onChange={toggleAll}
    />
  );
}

/**
 * The checkbox above the cards that selects all rows or none. It draws nothing if a person cannot
 * select several rows with checkboxes.
 */
export function CardSelectAll() {
  // The part that joins the toolbar mounts only with its checkbox. Otherwise the Tab key could stop
  // at a checkbox that is gone.
  const isShown = useTableValue(canSelectAll);
  return isShown ? <SelectAllItem /> : null;
}

/** What `getCardToolbarParts` needs to know. */
interface CardToolbarInput {
  /** The `toolbarActions` of the app. Null shows none. */
  actions: ReactNode;
  /** Whether the table is as narrow as a phone. Then the actions stand in `MoreActions`. */
  isNarrow: boolean;
  /** The search field, which `DefaultToolbar` keeps while the layout changes. */
  search: ReactNode;
}

/**
 * Returns the parts of the default toolbar above cards and above a narrow list view, in their order.
 * The toolbar is one row that never wraps, so every action without a place in it stands in the
 * popover of `MoreActions`. Each part has a key, because `DefaultToolbar` swaps these parts with the
 * ones of the table layout inside one `Toolbar`.
 */
export function getCardToolbarParts({
  actions,
  isNarrow,
  search,
}: CardToolbarInput): ReadonlyArray<ReactNode> {
  // A condition of the app that gave `false` shows nothing.
  const shown = typeof actions === "boolean" ? null : actions;
  return [
    <CardSelectAll key="select-all" />,
    <div
      key="card-buttons"
      data-toolbar-group=""
      // Without a checkbox before it, the first icon stands close to the line of the cards.
      className="flex shrink-0 items-center first:-ms-(--edge-shift) empty:hidden print:hidden"
    >
      <ColumnsPanelTrigger />
      <FilterPanelTrigger />
      <CardSortButton />
    </div>,
    isNarrow || shown == null ? null : (
      // Buttons that need more room than the row has scroll here, so the search and `MoreActions`
      // stay in view. The padding keeps their focus rings visible.
      <div
        key="card-actions"
        className="-my-1 flex min-w-0 items-center gap-1.5 overflow-x-auto p-1"
      >
        {shown}
      </div>
    ),
    search,
    <MoreActions key="more" actions={isNarrow ? shown : null} />,
  ];
}
