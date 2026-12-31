import Checkbox from "@romardoinog/harmos-ui/Checkbox";
import { FormControlLabel } from "@romardoinog/harmos-ui/FormControl";
import IconButton from "@romardoinog/harmos-ui/IconButton";

import { useTable, useTableValue } from "../../../core/table-context";
import showsCards from "../../../core/utils/shows-cards";
import { type ColumnState } from "../../../types/column";
import getColumnTitle from "../../grid/get-column-title";
import { canPersonOpenMenu } from "../../header/ColumnMenu";
import useLabels from "../../shell/use-labels";
import DropLine from "../DropLine";
import { DROP_KEY_ATTRIBUTE, type DragMove } from "../use-drag-move";

import { GripIcon, KebabIcon } from "../../toolbar/icons";

interface ColumnEntryProps {
  column: ColumnState;
  isVisible: boolean;
  /** False for a column that a person cannot move, for example a pinned or a hidden one. */
  isMovable: boolean;
  /** Whether any column has a handle, so the others leave its room free. */
  hasHandles: boolean;
  drag: DragMove;
  /** Moves the column one place up (-1) or down (1). */
  onMove: (field: string, step: -1 | 1) => void;
  /** The id of the text that explains the keys of the handle. */
  hintId: string;
}

/** Opens the menu of a column in the card layout, because cards have no titles with a menu button. */
function MenuButton({ column }: Pick<ColumnEntryProps, "column">) {
  const { api } = useTable();
  const { columnMenu } = useLabels();
  const { field } = column;
  const title = useTableValue((table) => getColumnTitle(table, column));
  const isShown = useTableValue(
    (table) => showsCards(table) && canPersonOpenMenu(table, field),
  );
  if (!isShown) return null;

  function openMenu() {
    // The panel closes first, because it gives the focus back and the menu then takes it.
    api.hidePanel();
    api.showColumnMenu(field);
  }
  return (
    <IconButton
      size="small"
      aria-label={columnMenu(title)}
      aria-haspopup="menu"
      className="text-muted"
      onClick={openMenu}
    >
      <KebabIcon />
    </IconButton>
  );
}

/** One column of the columns panel: its handle, its checkbox and the button of its menu. */
export default function ColumnEntry({
  column,
  isVisible,
  isMovable,
  hasHandles,
  drag,
  onMove,
  hintId,
}: ColumnEntryProps) {
  const { api } = useTable();
  const { movePanelColumn } = useLabels();
  const { field, headerName, hideable } = column;
  const isDragged = drag.draggedKey === field;
  return (
    <li
      {...{ [DROP_KEY_ATTRIBUTE]: field }}
      className={`relative flex items-center gap-1 ${isDragged ? "opacity-50" : ""}`}
    >
      {isMovable ? (
        <IconButton
          {...drag.getHandleProps(field)}
          size="small"
          aria-label={movePanelColumn(headerName)}
          aria-describedby={hintId}
          onKeyDown={(event) => {
            if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
            event.preventDefault();
            onMove(field, event.key === "ArrowUp" ? -1 : 1);
          }}
          className="cursor-grab touch-none text-muted active:cursor-grabbing"
        >
          <GripIcon />
        </IconButton>
      ) : null}
      {hasHandles && !isMovable ? (
        <span className="size-8 shrink-0 pointer-coarse:size-11" />
      ) : null}
      <FormControlLabel
        className="min-h-8 min-w-0 flex-1"
        control={
          <Checkbox
            size="small"
            checked={isVisible}
            disabled={hideable === false}
            onChange={(_event, checked) =>
              api.setColumnVisibility(field, checked)
            }
          />
        }
        label={<span className="block truncate">{headerName}</span>}
      />
      <MenuButton column={column} />
      {drag.place?.key === field ? <DropLine side={drag.place.side} /> : null}
    </li>
  );
}
