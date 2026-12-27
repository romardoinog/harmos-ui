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
 * The look of the box around the button, which stands in the row of the title. With a mouse, it takes
 * its place only while the title sets `--has-menu` to 1. On a touch screen it always has its place.
 */
const BUTTON_BOX =
  "pointer-fine:w-[calc(var(--has-menu)*--spacing(6))] pointer-fine:opacity-(--has-menu) pointer-fine:transition-opacity motion-reduce:transition-none";

const TITLE_BUTTON_SIZE = `${ROW_TOUCH_SIZE} pointer-fine:size-6 pointer-fine:rounded-lg`;

/**
 * Puts the button on the free side of the title. The margins take the gap of the row back, and for a
 * finger also a part of the empty space, because the button is wider than its icon.
 */
function getPlaceClass({ headerAlign }: ColumnState) {
  return headerAlign === "end"
    ? "order-first pointer-fine:-me-1 pointer-coarse:-ms-3"
    : "pointer-fine:-ms-1 pointer-coarse:-ms-2 pointer-coarse:-me-1";
}

/** Whether a person can open the menu of a column. `api.showColumnMenu` always opens it. */
export function canPersonOpenMenu({ api, store }: Table, field: string) {
  if (store.getProps().disableColumnMenu === true) return false;
  const column = api.getColumn(field);
  return column != null && column.disableColumnMenu !== true;
}

interface ColumnMenuProps {
  column: ColumnState;
  /** The menu opens here if the title has no button. */
  titleElement: HTMLElement | null;
}

/** The button with the menu of a column: the actions of the table, or the menu of the app. */
export default function ColumnMenu({ column, titleElement }: ColumnMenuProps) {
  const { api } = useTable();
  const labels = useLabels();
  const { field } = column;
  const title = useTableValue((table) => getColumnTitle(table, column));
  const [button, setButton] = useState<HTMLElement | null>(null);
  const isOpen = useTableValue(
    ({ store }) => store.getState().openColumnMenu === field,
  );
  const hasButton = useTableValue((table) => canPersonOpenMenu(table, field));
  const isCard = useTableValue(showsCards);
  const OwnItems = useTableValue(
    ({ store }) => store.getProps().slots?.columnMenu ?? null,
  );
  const Items = OwnItems ?? ColumnMenuItems;

  const boxClass = isCard ? "" : `${BUTTON_BOX} ${getPlaceClass(column)}`;
  return (
    <>
      {hasButton ? (
        <span className={`flex shrink-0 items-center ${boxClass}`}>
          <IconButton
            {...TITLE_BUTTON_EVENTS}
            ref={setButton}
            aria-label={labels.columnMenu(title)}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            tabIndex={-1}
            size={isCard ? "medium" : "small"}
            className={`text-muted ${isCard ? "" : TITLE_BUTTON_SIZE}`}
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
