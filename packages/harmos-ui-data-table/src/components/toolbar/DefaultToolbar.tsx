import useMediaQuery from "@romardoinog/harmos-ui/useMediaQuery";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import ColumnsPanelTrigger from "./ColumnsPanelTrigger";
import ComputedColumnsPanelTrigger from "./ComputedColumnsPanelTrigger";
import DensityMenu from "./DensityMenu";
import ExportMenu from "./ExportMenu";
import FilterPanelTrigger from "./FilterPanelTrigger";
import PivotPanelTrigger from "./PivotPanelTrigger";
import QuickFilter from "./QuickFilter";
import RedoButton from "./RedoButton";
import Toolbar from "./Toolbar";
import ToolbarSummary from "./ToolbarSummary";
import UndoButton from "./UndoButton";

/** The query of the `max-md` classes below. There, the actions stand in a row under the search. */
const BELOW_MD = "(width < 48rem)";

/** Buttons that belong together. Each trigger can draw nothing, and an empty group takes no gap. */
const GROUP = "flex flex-wrap items-center empty:hidden";

/** Whether there can be a change to take back: an edit, or a step of an app that uses the history. */
function hasHistory({ store }: Table) {
  const { columns, historyStackSize, onUndo, onRedo } = store.getProps();
  if (historyStackSize === 0) return false;
  if (onUndo != null || onRedo != null) return true;
  const { undoSteps, redoSteps } = store.getState();
  if (undoSteps.length > 0 || redoSteps.length > 0) return true;
  return columns.some((column) => column.editable === true);
}

/** The toolbar of a table without a `toolbar` slot. Each part checks if the app allows it. */
export default function DefaultToolbar() {
  const actions = useTableValue(
    ({ store }) => store.getProps().toolbarActions ?? null,
  );
  const isHistoryShown = useTableValue(hasHistory);
  const isBelowMd = useMediaQuery(BELOW_MD);
  const summary = <ToolbarSummary key="summary" />;
  const search = <QuickFilter key="search" />;
  const actionsRow =
    actions == null ? null : (
      <div
        key="actions"
        // The HTML of a server has the order of a wide screen, so a phone needs `order-last` until
        // React runs.
        className="flex flex-wrap items-center gap-1.5 max-md:order-last max-md:w-full"
      >
        {actions}
      </div>
    );
  return (
    <Toolbar>
      <div
        data-toolbar-group=""
        // The margin puts the first icon in line with the cells below. `flex-1` takes only the room
        // beside the search, so on a small screen the groups wrap there and the search stays beside
        // them. The app can turn off every button, and the empty box would still take a gap.
        className="-ms-1.5 inline-flex min-h-8 flex-wrap items-center gap-2 not-has-[button]:hidden max-md:flex-1 pointer-coarse:-ms-3 pointer-coarse:min-h-11 print:hidden max-lg:pointer-coarse:flex-1"
      >
        <div className={GROUP}>
          <ColumnsPanelTrigger />
          <FilterPanelTrigger />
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
      {/* The Tab key and the arrow keys follow the order of the elements. The keys let React move
      them, so an open search stays open. */}
      {isBelowMd
        ? [summary, search, actionsRow]
        : [actionsRow, summary, search]}
    </Toolbar>
  );
}
