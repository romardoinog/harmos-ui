import { type ReactNode } from "react";

interface WindowFrameProps {
  /** The file name or the name of the app, which the tab shows. */
  title: string;
  children: ReactNode;
  className?: string;
}

/** A frame that looks like a window of a code editor, with three dots and one tab above the content. */
export default function WindowFrame({
  title,
  children,
  className = "",
}: WindowFrameProps) {
  return (
    // The last child takes the bottom corners of the frame. Without them, the frame cuts the corners of a focus ring inside the child.
    <div
      className={`overflow-hidden rounded-2xl border border-line bg-panel *:last:rounded-b-[inherit] ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-ink/15" />
          <span className="size-2.5 rounded-full bg-ink/15" />
          <span className="size-2.5 rounded-full bg-ink/15" />
        </span>
        <span className="rounded-md border border-line bg-card px-2.5 py-1 font-mono text-xs text-muted">
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}
