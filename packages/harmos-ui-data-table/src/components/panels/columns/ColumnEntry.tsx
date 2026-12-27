import Checkbox from "@romardoinog/harmos-ui/Checkbox";
import { FormControlLabel } from "@romardoinog/harmos-ui/FormControl";
import IconButton from "@romardoinog/harmos-ui/IconButton";

import { useTable } from "../../../core/table-context";
import { type ColumnState } from "../../../types/column";
import useLabels from "../../shell/use-labels";
import DropLine from "../DropLine";
import { DROP_KEY_ATTRIBUTE, type DragMove } from "../use-drag-move";

import { GripIcon } from "../../toolbar/icons";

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

/** One column of the columns panel: its handle and its checkbox. */
export default function ColumnEntry({
  column: { field, headerName, hideable },
  isVisible,
  isMovable,
  hasHandles,
  drag,
  onMove,
  hintId,
}: ColumnEntryProps) {
  const { api } = useTable();
  const { movePanelColumn } = useLabels();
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
      {drag.place?.key === field ? <DropLine side={drag.place.side} /> : null}
    </li>
  );
}
