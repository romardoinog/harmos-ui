import { type ComponentProps } from "react";

/** Makes one solid icon from its path in a 24 by 24 box. */
export function createIcon(path: string, fillRule?: "evenodd") {
  return function Icon(props: ComponentProps<"svg">) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        fill="currentColor"
        aria-hidden="true"
        {...props}
      >
        <path d={path} fillRule={fillRule} clipRule={fillRule} />
      </svg>
    );
  };
}

/** Three vertical column bars. */
export const ColumnsIcon = createIcon(
  "M4.5 4h1A1.5 1.5 0 0 1 7 5.5v13A1.5 1.5 0 0 1 5.5 20h-1A1.5 1.5 0 0 1 3 18.5v-13A1.5 1.5 0 0 1 4.5 4zm7 0h1A1.5 1.5 0 0 1 14 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 10 18.5v-13A1.5 1.5 0 0 1 11.5 4zm7 0h1A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 18.5 4z",
);

/** Three lines that get shorter, like a funnel. */
export const FilterIcon = createIcon(
  "M4.5 5h15a1.5 1.5 0 0 1 0 3h-15a1.5 1.5 0 0 1 0-3zm3 5.5h9a1.5 1.5 0 0 1 0 3h-9a1.5 1.5 0 0 1 0-3zm3.5 5.5h2a1.5 1.5 0 0 1 0 3h-2a1.5 1.5 0 0 1 0-3z",
);

/** A table with a title row and a title column. */
export const PivotIcon = createIcon(
  "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4 6v10h10V9H9z",
  "evenodd",
);

/** A slanted f, the sign of a formula. */
export const FormulaIcon = createIcon(
  "M17.5 2.5h-2.2a4.2 4.2 0 0 0-4.1 3.5l-.6 3.5H7.2a1.2 1.2 0 1 0 0 2.4h3l-1.4 5.6A1.8 1.8 0 0 1 7 19H5.8a1.2 1.2 0 1 0 0 2.4H7a4.2 4.2 0 0 0 4.1-3.5l1.2-6H16a1.2 1.2 0 1 0 0-2.4h-3.2l.6-3.1a1.8 1.8 0 0 1 1.8-1.5h2.3a1.2 1.2 0 1 0 0-2.4z",
);

/** An arrow into a tray. */
export const DownloadIcon = createIcon(
  "M12 3a1.25 1.25 0 0 1 1.25 1.25V11h2.9a1 1 0 0 1 .74 1.67l-4.15 4.58a1 1 0 0 1-1.48 0l-4.15-4.58A1 1 0 0 1 7.85 11h2.9V4.25A1.25 1.25 0 0 1 12 3zM4.5 18.5h15a1.25 1.25 0 1 1 0 2.5h-15a1.25 1.25 0 1 1 0-2.5z",
);

/** Rows between two edges. */
export const DensityIcon = createIcon(
  "M4.5 4h15a1.5 1.5 0 0 1 0 3h-15a1.5 1.5 0 0 1 0-3zm0 6.5h15a1.5 1.5 0 0 1 0 3h-15a1.5 1.5 0 0 1 0-3zm0 6.5h15a1.5 1.5 0 0 1 0 3h-15a1.5 1.5 0 0 1 0-3z",
);

/** Three dots one above the other, for a button that opens a menu. */
export const KebabIcon = createIcon(
  "M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
);

/** An arrow that turns back. */
export const UndoIcon = createIcon(
  "M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z",
);

/** An arrow that turns forward. */
export const RedoIcon = createIcon(
  "M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z",
);

/** Six dots, the sign of a part that a person can drag. */
export const GripIcon = createIcon(
  "M9 4.25a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm6 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm-6 6a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm6 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm-6 6a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zm6 0a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5z",
);
