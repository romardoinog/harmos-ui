import { type ReactNode } from "react";

import { type CellCoordinates } from "../../features/selection/types";
import useFloatingPlace from "./use-floating-place";

/**
 * The place of a field that can cover the cells around it. The same element stays while the field
 * opens and closes, so the field keeps its focus.
 */
export default function FloatingFrame({
  cell,
  isFloating,
  children,
}: {
  cell: CellCoordinates;
  isFloating: boolean;
  children: ReactNode;
}) {
  const { className, style } = useFloatingPlace(cell);
  if (!isFloating) return <div className="h-full">{children}</div>;
  return (
    <div className={`flex w-80 ${className}`} style={style}>
      {children}
    </div>
  );
}
