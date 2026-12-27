import { type ReactNode } from "react";

import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";

/**
 * The narrow place in front of the cells for the number of a row, with `formulaA1Notation`. It
 * stays in view beside the pinned columns. The titles draw it empty, so the columns line up. Cards
 * and the list view have none.
 */
export default function RowNumberPlace({
  className,
  children,
}: {
  /** The background, which must be opaque, and the line below. */
  className: string;
  children?: ReactNode;
}) {
  const width = useTableValue((table) => {
    const isList = table.store.getProps().listView === true;
    if (isList || showsCards(table)) return 0;
    return table.selectors.columns().rowNumberWidth;
  });
  if (width === 0) return null;
  return (
    <span
      aria-hidden="true"
      className={`sticky start-0 z-1 flex shrink-0 items-center justify-center border-line font-mono text-[0.625rem] font-normal text-muted [[data-end-space]>&]:pb-0.5 ${className}`}
      style={{ width }}
    >
      {children}
    </span>
  );
}
