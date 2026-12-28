import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  useMemo,
} from "react";
import Menu from "@romardoinog/harmos-ui/Menu";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import isForwardArrow from "../../core/utils/is-forward-arrow";
import showsCards from "../../core/utils/shows-cards";
import { type CellParams } from "../../types/column";
import { isFromPortal } from "../grid/use-cell-events";
import useLabels from "../shell/use-labels";
import { ActionsContext, type ActionsPlace } from "./actions-context";
import CellButton from "./CellButton";

import { KebabIcon } from "../toolbar/icons";

/** The props of `ActionsCell`: the params of `renderCell`, and the actions as children. */
export interface ActionsCellProps<Row extends object = object>
  extends CellParams<Row> {
  /**
   * One `ActionsCellItem` per action, also inside of a fragment. Each one must be an
   * `ActionsCellItem` itself, because the table cannot look into a component around it, and
   * `showInMenu` then has no effect.
   */
  children: ReactNode;
}

const MENU_PLACE: ActionsPlace = { isInMenu: true, tabIndex: -1 };

/** Lists the children, and the ones of each fragment in its place. */
function listActions(children: ReactNode): Array<ReactNode> {
  const actions: Array<ReactNode> = [];
  for (const child of Children.toArray(children)) {
    if (
      !isValidElement<{ children?: ReactNode }>(child) ||
      child.type !== Fragment
    ) {
      actions.push(child);
      continue;
    }
    for (const action of listActions(child.props.children)) {
      if (!isValidElement(action)) {
        actions.push(action);
        continue;
      }
      // The first children of two fragments have the same key.
      const key = `${child.key}${action.key}`;
      actions.push(cloneElement(action, { key }));
    }
  }
  return actions;
}

/** Splits the actions into the buttons of the cell and the items of the menu. */
function splitActions(children: ReactNode) {
  const buttons: Array<ReactNode> = [];
  const items: Array<ReactNode> = [];
  for (const child of listActions(children)) {
    const isInMenu =
      isValidElement<{ showInMenu?: boolean }>(child) &&
      child.props.showInMenu === true;
    (isInMenu ? items : buttons).push(child);
  }
  return { buttons, items };
}

/** Moves the focus to the next action with an arrow. Behind the last one, the table moves it. */
function moveBetweenActions(table: Table, event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget, target } = event;
  if (key !== "ArrowLeft" && key !== "ArrowRight") return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!(target instanceof HTMLElement) || isFromPortal(event)) return;
  const actions = [
    ...currentTarget.querySelectorAll<HTMLElement>(
      "button:not(:disabled), a[href]",
    ),
  ];
  const step = isForwardArrow(table, key) ? 1 : -1;
  const next = actions[actions.indexOf(target) + step];
  if (next === undefined) return;
  event.preventDefault();
  event.stopPropagation();
  next.focus();
}

/**
 * The buttons of a row in a column of the type `actions`.
 *
 * @example
 * renderCell: (params) => (
 *   <ActionsCell {...params}>
 *     <ActionsCellItem label="Edit" icon={<EditIcon />} onClick={edit} />
 *   </ActionsCell>
 * )
 */
export default function ActionsCell<Row extends object>({
  children,
  colDef,
  tabIndex,
}: ActionsCellProps<Row>) {
  const table = useTable();
  const isCards = useTableValue(showsCards);
  const { moreActions } = useLabels();
  const { buttons, items } = splitActions(children);
  const cellPlace = useMemo(() => ({ isInMenu: false, tabIndex }), [tabIndex]);
  return (
    <div
      role="toolbar"
      aria-label={colDef.headerName}
      // A card has no column width to fit the actions into, so they can take a second line there.
      className={`inline-flex max-w-full items-center gap-1 align-middle ${isCards ? "flex-wrap justify-end" : ""}`}
      onKeyDown={(event) => moveBetweenActions(table, event)}
    >
      <ActionsContext value={cellPlace}>{buttons}</ActionsContext>
      {items.length === 0 ? null : (
        <Menu
          placement="bottom-end"
          trigger={
            <CellButton aria-label={moreActions} tabIndex={tabIndex}>
              <KebabIcon />
            </CellButton>
          }
        >
          <ActionsContext value={MENU_PLACE}>{items}</ActionsContext>
        </Menu>
      )}
    </div>
  );
}
