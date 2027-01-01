import { type ReactNode } from "react";

/**
 * The classes of the frame of a window. The last child takes the bottom corners of the frame.
 * Without them, the frame cuts the corners of a focus ring inside the child.
 */
export const WINDOW_FRAME_CLASS =
  "overflow-hidden rounded-2xl border border-line bg-panel *:last:rounded-b-[inherit]";

/** The classes of the title bar of a window, without the gap between its parts. */
export const WINDOW_BAR_CLASS =
  "flex items-center border-b border-line px-4 py-2.5";

/** The three dots at the start of the title bar of a window. They are decoration. */
export function WindowDots() {
  return (
    <span aria-hidden="true" className="flex shrink-0 gap-1.5">
      <span className="size-2.5 rounded-full bg-ink/15" />
      <span className="size-2.5 rounded-full bg-ink/15" />
      <span className="size-2.5 rounded-full bg-ink/15" />
    </span>
  );
}

/** A tab of a window that shows a file name and does nothing on a press. */
export function WindowTab({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md border border-line bg-card px-2.5 py-1 font-mono text-xs text-muted">
      {children}
    </span>
  );
}

interface WindowFrameProps {
  /** What the title bar shows beside the three dots. */
  bar: ReactNode;
  children: ReactNode;
}

/** A frame that looks like a window of a code editor, with a title bar above the content. */
export default function WindowFrame({ bar, children }: WindowFrameProps) {
  return (
    <div className={WINDOW_FRAME_CLASS}>
      <div className={`${WINDOW_BAR_CLASS} gap-3`}>
        <WindowDots />
        {bar}
      </div>
      {children}
    </div>
  );
}
