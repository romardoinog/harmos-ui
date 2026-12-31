/**
 * Holds the space of the columns that a row leaves out, because they are out of view or because a
 * cell of a row above covers them.
 */
export default function ColumnGap({ width }: { width: number }) {
  if (width === 0) return null;
  return (
    <div
      role="presentation"
      // A row with `rowSpanning` gives the pointer back to its children. The gap lies over the
      // covering cell, which needs the pointer.
      className="pointer-events-none! shrink-0"
      style={{ width }}
    />
  );
}
