import { type MouseEvent, type ReactNode, useState } from "react";
import Popover from "@romardoinog/harmos-ui/Popover";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { DROPDOWN_TRIGGER_ATTRIBUTE } from "../panels/Dropdown";
import isPanelDisabled from "../panels/is-panel-disabled";
import useLabels from "../shell/use-labels";
import ComputedColumnsPanelTrigger, {
  canAddComputedColumn,
} from "./ComputedColumnsPanelTrigger";
import DensityMenu from "./DensityMenu";
import ExportMenu, { canExport } from "./ExportMenu";
import getTriggerContent from "./get-trigger-content";
import PivotPanelTrigger from "./PivotPanelTrigger";
import RedoButton from "./RedoButton";
import ToolbarButton from "./ToolbarButton";
import { ToolbarContext } from "./toolbar-context";
import UndoButton from "./UndoButton";

import { KebabIcon } from "./icons";

/** A dropdown that opens from the popover stands at the "More" button, because the popover closes. */
const PANEL_NAMES = { [DROPDOWN_TRIGGER_ATTRIBUTE]: "pivot computedColumn" };

/** A button in the popover is a row with its icon and its text. */
const ITEM = "w-full justify-start text-start text-ink";

/**
 * The button is the last one of the row, so its end margin puts it at the usual distance to the
 * frame. The search before it has the same end margin, for a row that ends with the search. The start
 * margin undoes that one, so the two buttons keep the gap of the toolbar and do not overlap. An open
 * search field has no end margin, so the start margin leaves after it.
 */
const EDGE_MARGINS =
  "ms-(--edge-shift) -me-(--edge-shift) [[data-toolbar-search=open]+&]:ms-0";

/** Whether there can be a change to take back: an edit, or a step of an app that uses the history. */
export function hasHistory({ store }: Table): boolean {
  const { columns, historyStackSize, onUndo, onRedo } = store.getProps();
  if (historyStackSize === 0) return false;
  if (onUndo != null || onRedo != null) return true;
  const { undoSteps, redoSteps } = store.getState();
  if (undoSteps.length > 0 || redoSteps.length > 0) return true;
  return columns.some((column) => column.editable === true);
}

/** Whether one of the buttons of the table shows in the popover. */
function hasTableActions(table: Table): boolean {
  return (
    table.store.getProps().disableDensitySelector !== true ||
    canExport(table) ||
    !isPanelDisabled(table, "pivot") ||
    canAddComputedColumn(table) ||
    hasHistory(table)
  );
}

/** What closes the popover after a press, if it is a direct child of the wrapper. */
const ACTION = "button, a[href], [role=button], [role=menuitem]";

/** A field, or a button with its own popup. The closed popover would remove it while it is in use. */
const KEEPS_OPEN = "input, textarea, select, [aria-haspopup]";

/**
 * Whether a press closes the popover. The press must be on an enabled `ACTION` that is a direct
 * child of the wrapper, and the wrapper must hold no `KEEPS_OPEN` element at any depth. A button
 * deeper in belongs to a control of the app, such as a step of a number field. Other content, such
 * as a `Chip` beside a direct button, does not keep the popover open.
 */
const isActionClick = ({ target, currentTarget }: MouseEvent<HTMLElement>) => {
  if (!(target instanceof Element)) return false;
  const action = target.closest(ACTION);
  // React also sends the clicks in a dialog of the app, which stands elsewhere in the page.
  if (action == null || action.parentElement !== currentTarget) return false;
  // A loading button of HARMOS UI keeps the focus, so a key still sends its click.
  if (action.matches(":disabled, [aria-disabled=true]")) return false;
  return currentTarget.querySelector(KEEPS_OPEN) == null;
};

interface MoreActionsProps {
  /**
   * The buttons of the app, if the toolbar has no room for them. Null shows none. A press on an
   * enabled button, link with `href`, `role="button"` or `role="menuitem"` that is a direct child
   * closes the popover and unmounts the buttons, so a dialog that the app renders in here closes
   * too. The popover stays open if the app also passed a field or an element with `aria-haspopup`.
   */
  actions: ReactNode;
}

function MorePopover({ actions }: MoreActionsProps) {
  const labels = useLabels();
  const isHistoryShown = useTableValue(hasHistory);
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <Popover
      open={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={close}
      aria-label={labels.moreActions}
      className="flex min-w-44 flex-col p-1.5"
      trigger={
        <ToolbarButton
          startIcon={<KebabIcon />}
          className={`px-0 pointer-coarse:px-0 ${EDGE_MARGINS}`}
          {...PANEL_NAMES}
          {...getTriggerContent(null, labels.moreActions)}
        />
      }
    >
      {/* React passes a context through a popover. The arrow keys of the toolbar do not reach these
      buttons, so each one must be a stop of the Tab key. */}
      <ToolbarContext value={null}>
        <PivotPanelTrigger className={ITEM} onClick={close}>
          {labels.pivot}
        </PivotPanelTrigger>
        <ComputedColumnsPanelTrigger className={ITEM} onClick={close}>
          {labels.addComputedColumn}
        </ComputedColumnsPanelTrigger>
        <DensityMenu className={ITEM}>{labels.density}</DensityMenu>
        <ExportMenu className={ITEM}>{labels.export}</ExportMenu>
        {isHistoryShown ? (
          <>
            <UndoButton className={ITEM}>{labels.undo}</UndoButton>
            <RedoButton className={ITEM}>{labels.redo}</RedoButton>
          </>
        ) : null}
        {actions == null ? null : (
          // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the clicks of the buttons in it.
          // biome-ignore lint/a11y/useKeyWithClickEvents: the buttons in it take the keys.
          <div
            className="flex flex-col gap-1.5 not-first:mt-1.5 not-first:border-t not-first:border-line not-first:pt-1.5"
            onClick={(event) => {
              if (isActionClick(event)) close();
            }}
          >
            {actions}
          </div>
        )}
      </ToolbarContext>
    </Popover>
  );
}

/**
 * The last button of the one-row toolbar. It opens the actions without a place in that row, and draws
 * nothing if there is no such action.
 */
export default function MoreActions({ actions }: MoreActionsProps) {
  const hasOwnActions = useTableValue(hasTableActions);
  if (!hasOwnActions && actions == null) return null;
  return <MorePopover actions={actions} />;
}
