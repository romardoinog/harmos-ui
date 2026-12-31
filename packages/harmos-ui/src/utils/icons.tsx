import { type ComponentProps } from "react";

/** The props of an inner icon: the props of its `svg`. */
export type IconProps = ComponentProps<"svg">;

/**
 * Makes one icon from its path in a 24 by 24 box. The package draws its few inner icons
 * itself, so an app is free to use any icon library.
 */
function createIcon(path: string, isFilled = false) {
  return function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        fill={isFilled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        <path d={path} />
      </svg>
    );
  };
}

/** A tick. */
export const CheckIcon = createIcon("M5 12.5l4.5 4.5L19 7.5");
/** A short line, for a box that is partly selected. */
export const MinusIcon = createIcon("M6 12h12");
/** A plus. */
export const PlusIcon = createIcon("M12 5v14M5 12h14");
/** A cross that closes or clears. */
export const CloseIcon = createIcon("M6 6l12 12M18 6L6 18");
/** An arrow head that points down. */
export const ChevronDownIcon = createIcon("M6 9l6 6 6-6");
/** An arrow head that points left. */
export const ChevronLeftIcon = createIcon("M15 6l-6 6 6 6");
/** An arrow head that points right. */
export const ChevronRightIcon = createIcon("M9 6l6 6-6 6");
/** An arrow that points up. */
export const ArrowUpIcon = createIcon("M12 19V5M6 11l6-6 6 6");
/** Two arrow heads that point left. */
export const FirstPageIcon = createIcon("M12 6l-6 6 6 6M19 6l-6 6 6 6");
/** Two arrow heads that point right. */
export const LastPageIcon = createIcon("M12 6l6 6-6 6M5 6l6 6-6 6");
/** Three dots in a row. */
export const MoreIcon = createIcon("M5 12h.01M12 12h.01M19 12h.01");
/** A magnifying glass. */
export const SearchIcon = createIcon(
  "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
);
/** Three upright bars, for the columns of a table. */
export const ColumnsIcon = createIcon("M4 5h16v14H4zM9.5 5v14M14.5 5v14");
/** A window with a bar at its start, for the button that opens a side menu. */
export const SidebarIcon = createIcon("M4 5h16v14H4zM9.5 5v14");
/** A page of a calendar. */
export const CalendarIcon = createIcon(
  "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4",
);
/** Two sheets of paper, for a button that copies. */
export const CopyIcon = createIcon("M9 9h11v11H9zM5 15H4V4h11v1");
/** A letter i in a circle. */
export const InfoIcon = createIcon(
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
);
/** A tick in a circle. */
export const SuccessIcon = createIcon(
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 12.5l2.5 2.5 4.5-5",
);
/** An exclamation mark in a triangle. */
export const WarningIcon = createIcon("M12 4l9 16H3l9-16zM12 10v4M12 17h.01");
/** An exclamation mark in a circle. */
export const ErrorIcon = createIcon(
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5M12 16h.01",
);
/** A filled star. */
export const StarIcon = createIcon(
  "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.500 9.7l5.900-.8L12 3.500z",
  true,
);
/** A person. */
export const PersonIcon = createIcon(
  "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20a7.500 7.500 0 0 1 15 0",
);
