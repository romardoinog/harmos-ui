import { useRef } from "react";

import { CELL_FIELD_ATTRIBUTE } from "../../features/focus/utils/find-element";
import { type RowId } from "../../features/rows/types";
import ListRow from "../rows/ListRow";
import { useSlots } from "../shell/shell-context";
import useCellEvents from "./use-cell-events";
import useFocusTarget from "./use-focus-target";

/** The one cell of a row in the list view. `ListRow` draws what stands inside. */
export default function ListCell({
  id,
  field,
  index,
}: {
  id: RowId;
  field: string;
  /** The index in the row, from 0. It is 1 behind a checkbox. */
  index: number;
}) {
  const slot = useSlots();
  const events = useCellEvents(id, field);
  const ref = useRef<HTMLDivElement | null>(null);
  const handleFocus = useFocusTarget(ref, { kind: "cell", id, field });
  return (
    <div
      ref={ref}
      role="gridcell"
      tabIndex={-1}
      {...{ [CELL_FIELD_ATTRIBUTE]: field }}
      aria-colindex={index + 1}
      className={`${slot.cell} flex-auto`}
      onFocus={handleFocus}
      {...events}
    >
      <ListRow id={id} />
    </div>
  );
}
