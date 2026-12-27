import { type DragMove } from "../use-drag-move";

import { GripIcon } from "../../toolbar/icons";

/** The handle that drags a field. A screen reader and the keyboard use the menu of the field. */
export default function PivotGrip({
  drag,
  dropKey,
}: {
  drag: DragMove;
  dropKey: string;
}) {
  return (
    <span
      {...drag.getHandleProps(dropKey)}
      aria-hidden="true"
      className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center text-base text-muted active:cursor-grabbing pointer-coarse:size-11"
    >
      <GripIcon />
    </span>
  );
}
