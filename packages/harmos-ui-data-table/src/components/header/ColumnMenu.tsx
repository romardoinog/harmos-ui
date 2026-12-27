import { useState } from "react";
import IconButton from "@romardoinog/harmos-ui/IconButton";
import Menu from "@romardoinog/harmos-ui/Menu";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type ColumnState } from "../../types/column";
import { ROW_TOUCH_SIZE } from "../cells/CellButton";
import getColumnTitle from "../grid/get-column-title";
import useLabels from "../shell/use-labels";
import ColumnMenuItems from "./ColumnMenuItems";
import { TITLE_BUTTON_EVENTS } from "./title-button-events";

import { KebabIcon } from "../toolbar/icons";

/**
 * The look of the box around the button. It lies over the padding of the title cell, so the text
 * keeps its place. With a mouse, it shows only while the cell sets `--has-menu` to 1. It has no
 * `top`, because the cell then centers it in the row, below the added space of the first titles.
 */
const BUTTON_BOX =
  "absolute pointer-fine:opacity-(--has-menu) pointer-fine:transition-opacity motion-reduce:transition-none";

const TITLE_BUTTON_SIZE = `${ROW_TOUCH_SIZE} pointer-fine:size-6 pointer-fine:rounded-lg`;

/**
 * Puts the button on the free side of the title. The resize handle lies over its outer edge. For a
 * finger the handle is wider, so the button stands further in and its icon stays clear. `MENU_SPACE`
 * in `ColumnHeader` keeps the text out of this place.
 */
function getPlaceClass({ headerAlign }: ColumnState) {
  return headerAlign === "end"
    ? "start-1 pointer-coarse:start-3"
    : "end-1 pointer-coarse:end-3";
}

/** Whether a person can open the menu of a column. `api.showColumnMenu` always opens it. */
export function canPersonOpenMenu({ api, store }: Table, field: string) {
  if (store.getProps().disableColumnMenu === true) return false;
  const column = api.getColumn(field);
  return column != null && column.disableColumnMenu !== true;
}

/** Whether the title of a column has a menu button. Above the cards, no title has one. */
export function hasMenuButton(table: Table, field: string): boolean {
  return !showsCards(table) && canPersonOpenMenu(table, field);
}

interface ColumnMenuProps {
  column: ColumnState;
  /** The menu opens here if the title has no button. */
  titleElement: HTMLElement | null;
}

/**
 * The button with the menu of a column: the actions of the table, or the menu of the app. Above the
 * cards there is no button, because `GridHeadSortBar` has one for all columns. The menu itself still
 * opens there with Ctrl and Enter on a title, and with `api.showColumnMenu`.
 */
export default function ColumnMenu({ column, titleElement }: ColumnMenuProps) {
  const { api } = useTable();
  const labels = useLabels();
  const { field } = column;
  const title = useTableValue((table) => getColumnTitle(table, column));
  const [button, setButton] = useState<HTMLElement | null>(null);
  const isOpen = useTableValue(
    ({ store }) => store.getState().openColumnMenu === field,
  );
  const hasButton = useTableValue((table) => hasMenuButton(table, field));
  const OwnItems = useTableValue(
    ({ store }) => store.getProps().slots?.columnMenu ?? null,
  );
  const Items = OwnItems ?? ColumnMenuItems;

  return (
    <>
      {hasButton ? (
        <span
          className={`flex shrink-0 items-center ${BUTTON_BOX} ${getPlaceClass(column)}`}
        >
          <IconButton
            {...TITLE_BUTTON_EVENTS}
            ref={setButton}
            aria-label={labels.columnMenu(title)}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            tabIndex={-1}
            size="small"
            className={`text-muted ${TITLE_BUTTON_SIZE}`}
            onClick={(event) => {
              event.stopPropagation();
              if (isOpen) api.hideColumnMenu();
              else api.showColumnMenu(field);
            }}
          >
            <KebabIcon />
          </IconButton>
        </span>
      ) : null}
      <Menu
        open={isOpen}
        onClose={() => api.hideColumnMenu()}
        anchorEl={button ?? titleElement}
      >
        <Items field={field} />
      </Menu>
    </>
  );
}
