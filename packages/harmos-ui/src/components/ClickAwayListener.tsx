import { type ReactNode, useEffect, useRef } from "react";

/** Runs `onClickAway` on a press outside its children, for example to close an own panel. */
export default function ClickAwayListener({
  onClickAway,
  children,
}: {
  onClickAway: (event: PointerEvent) => void;
  children: ReactNode;
}) {
  const isInside = useRef(false);
  useEffect(() => {
    function startPress() {
      isInside.current = false;
    }
    function endPress(event: PointerEvent) {
      if (!isInside.current) onClickAway(event);
    }
    // One press runs `startPress`, then `onPointerDownCapture` below, then `endPress`. `window`
    // comes first also when the React root is the `document`, as in Next.js.
    window.addEventListener("pointerdown", startPress, true);
    document.addEventListener("pointerdown", endPress);
    return () => {
      window.removeEventListener("pointerdown", startPress, true);
      document.removeEventListener("pointerdown", endPress);
    };
  }, [onClickAway]);
  return (
    // `contents` takes the element out of the layout.
    <div
      className="contents"
      // React also sends the press of a portal here, for example of a menu inside the children.
      onPointerDownCapture={() => {
        isInside.current = true;
      }}
    >
      {children}
    </div>
  );
}
