import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type CellCoordinates } from "../../features/selection/types";
import { FILL_HANDLE_ATTRIBUTE } from "../../features/selection/utils/subscribe-fill-handle";
import useLabels from "../shell/use-labels";

/**
 * The handle at the last cell of a selected block, or else at the focused cell. A drag fills the
 * cells next to it. The table follows the pointer itself, and Ctrl+D and Ctrl+R do the same with
 * the keyboard.
 */
export default function FillHandle({ id, field }: CellCoordinates) {
  const { fillHandle } = useLabels();
  const isCard = useTableValue(showsCards);
  const isShown = useTableValue(
    ({ api }) =>
      api.isCellEditable(id, field) && api.getCellMode(id, field) === "view",
  );
  if (!isShown) return null;
  // In a card, the handle stands on the line below the empty middle, so it covers and moves no text.
  const place = isCard
    ? "absolute start-1/2 top-full z-1 -ms-5 -mt-5 size-10 place-items-center"
    : "absolute end-0 bottom-0 z-1 size-4 place-items-end p-0.5 pointer-coarse:size-8";
  return (
    <button
      type="button"
      tabIndex={-1}
      {...{ [FILL_HANDLE_ATTRIBUTE]: "" }}
      aria-label={fillHandle}
      className={`grid shrink-0 cursor-crosshair touch-none ${place}`}
      // The cell keeps the focus.
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={({ currentTarget, pointerId, pointerType }) => {
        // A finger stays bound to the handle, and the cells below it would never see it.
        if (pointerType === "mouse") return;
        if (currentTarget.hasPointerCapture(pointerId)) {
          currentTarget.releasePointerCapture(pointerId);
        }
      }}
    >
      <span
        // A finger on it would stay bound to it, and the button could not let go of the finger.
        className={`pointer-events-none rounded-xs bg-accent ${isCard ? "size-3" : "size-2 pointer-coarse:size-3"}`}
      />
    </button>
  );
}
