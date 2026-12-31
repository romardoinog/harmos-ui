import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

/** Marks an element where a dragged entry can go. Its value is the key of the place. */
export const DROP_KEY_ATTRIBUTE = "data-drop-key";

/** How close to the edge of the list a drag scrolls it, and how far per frame, in pixels. */
const SCROLL_EDGE = 32;
const SCROLL_STEP = 6;

/** Where the pointer is now, and the handle that it holds. */
interface Pointer {
  handle: HTMLElement;
  x: number;
  y: number;
}

/** A place beside another entry. */
export interface DropPlace {
  key: string;
  side: "before" | "after";
}

/** A drag that a person does now, and the props that start one. */
export interface DragMove {
  draggedKey: string | null;
  /** Where the entry would go now. Null over a place that does not take it. */
  place: DropPlace | null;
  getHandleProps: (key: string) => {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    onPointerUp: (event: PointerEvent<HTMLElement>) => void;
    onPointerCancel: () => void;
    onLostPointerCapture: () => void;
  };
}

function findPlace(x: number, y: number): DropPlace | null {
  const element =
    document.elementFromPoint(x, y)?.closest(`[${DROP_KEY_ATTRIBUTE}]`) ?? null;
  if (element == null) return null;
  const { top, height } = element.getBoundingClientRect();
  return {
    key: element.getAttribute(DROP_KEY_ATTRIBUTE) ?? "",
    side: y < top + height / 2 ? "before" : "after",
  };
}

/** Scrolls the list around the handle if the pointer is at its edge. Returns whether it moved. */
function scrollAtEdge({ handle, y }: Pointer): boolean {
  let list = handle.parentElement;
  while (list != null) {
    const isScroller =
      list.scrollHeight > list.clientHeight &&
      getComputedStyle(list).overflowY === "auto";
    if (isScroller) break;
    list = list.parentElement;
  }
  if (list == null) return false;
  const { top, bottom } = list.getBoundingClientRect();
  const { scrollTop } = list;
  if (y < top + SCROLL_EDGE) list.scrollBy(0, -SCROLL_STEP);
  else if (y > bottom - SCROLL_EDGE) list.scrollBy(0, SCROLL_STEP);
  return list.scrollTop !== scrollTop;
}

/** Scrolls the list while the pointer rests at its edge, which brings other places under it. */
function useEdgeScroll(
  isDragging: boolean,
  pointerRef: RefObject<Pointer | null>,
  onScroll: (pointer: Pointer) => void,
) {
  const scrollList = useEffectEvent(() => {
    const pointer = pointerRef.current;
    if (pointer != null && scrollAtEdge(pointer)) onScroll(pointer);
  });
  useEffect(() => {
    if (!isDragging) return;
    let frame = requestAnimationFrame(function scroll() {
      scrollList();
      frame = requestAnimationFrame(scroll);
    });
    return () => cancelAnimationFrame(frame);
  }, [isDragging]);
}

/** Ends a drag with the Escape key. */
function useEscape(isDragging: boolean, endDrag: () => void) {
  const end = useEffectEvent(endDrag);
  useEffect(() => {
    if (!isDragging) return;
    function cancel(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // The panel around the entry also closes with Escape.
      event.stopPropagation();
      event.preventDefault();
      end();
    }
    document.addEventListener("keydown", cancel, true);
    return () => document.removeEventListener("keydown", cancel, true);
  }, [isDragging]);
}

/**
 * Moves the entries of a panel with a mouse, a pen or a finger. Each entry has a handle, so a
 * finger beside it still scrolls the list. Escape ends the drag without a move.
 */
export default function useDragMove({
  canDrop,
  onDrop,
}: {
  canDrop: (draggedKey: string, place: DropPlace) => boolean;
  onDrop: (draggedKey: string, place: DropPlace) => void;
}): DragMove {
  const [drag, setDrag] = useState<{
    key: string;
    place: DropPlace | null;
  } | null>(null);
  const pointerRef = useRef<Pointer | null>(null);
  const endDrag = () => setDrag(null);
  const isDragging = drag != null;

  function updatePlace({ x, y }: Pointer) {
    if (drag == null) return;
    const place = findPlace(x, y);
    const isAllowed = place != null && canDrop(drag.key, place);
    const next = isAllowed ? place : null;
    const isSame =
      next?.key === drag.place?.key && next?.side === drag.place?.side;
    if (!isSame) setDrag({ key: drag.key, place: next });
  }

  useEdgeScroll(isDragging, pointerRef, updatePlace);
  useEscape(isDragging, endDrag);

  return {
    draggedKey: drag?.key ?? null,
    place: drag?.place ?? null,
    getHandleProps: (key) => ({
      onPointerDown(event) {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        // The list scrolls after the first movement, and not for a click on a handle at its edge.
        pointerRef.current = null;
        setDrag({ key, place: null });
      },
      onPointerMove({ currentTarget, clientX, clientY, buttons }) {
        if (drag == null) return;
        if ((buttons & 1) === 0) {
          endDrag();
          return;
        }
        const pointer = { handle: currentTarget, x: clientX, y: clientY };
        pointerRef.current = pointer;
        updatePlace(pointer);
      },
      onPointerUp({ clientX, clientY }) {
        // The last movement can come right before the release, and `drag` does not have it yet. A
        // press without a movement drops nothing.
        const hasMoved = drag != null && pointerRef.current != null;
        const place = hasMoved ? findPlace(clientX, clientY) : null;
        if (place != null && canDrop(key, place)) onDrop(key, place);
        endDrag();
      },
      onPointerCancel: endDrag,
      // A menu of the browser can take the release. The drag would go on without a pointer, and
      // use up the next Escape, for example the one that closes a menu.
      onLostPointerCapture: endDrag,
    }),
  };
}
