import { type DropPlace } from "./use-drag-move";

/** The line at the edge of an entry where a dragged one would go. The entry needs `relative`. */
export default function DropLine({ side }: { side: DropPlace["side"] }) {
  const edge = side === "before" ? "-top-px" : "-bottom-px";
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 z-1 h-0.5 bg-accent ${edge}`}
    />
  );
}
