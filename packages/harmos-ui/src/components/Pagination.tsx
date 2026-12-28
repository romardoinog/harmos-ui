import { type ComponentProps, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { CONTROL_SIZES, FOCUS_RING } from "../utils/classes";
import getPaginationItems from "../utils/getPaginationItems";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FirstPageIcon,
  LastPageIcon,
  MoreIcon,
} from "../utils/icons";

/** A page number is a square. The small padding makes it wider only for a long number. */
const SQUARE_SIZES = {
  small: `${CONTROL_SIZES.small} min-w-8 px-1`,
  medium: `${CONTROL_SIZES.medium} min-w-10 px-1`,
  large: `${CONTROL_SIZES.large} min-w-12 px-1`,
} as const;

const styles = createStyles({
  slots: {
    root: "min-w-0",
    list: "flex flex-wrap items-center gap-1",
    item: `inline-grid place-items-center font-(weight:--label-weight) tabular-nums transition-colors hover:bg-ink/6 data-disabled:pointer-events-none data-disabled:opacity-40 aria-[current=page]:bg-(--tone) aria-[current=page]:text-(--on-tone) ${FOCUS_RING}`,
    gap: "inline-grid place-items-center text-muted",
  },
  variants: {
    size: {
      small: {
        item: `${SQUARE_SIZES.small} pointer-coarse:min-w-11`,
        gap: SQUARE_SIZES.small,
      },
      medium: {
        item: `${SQUARE_SIZES.medium} pointer-coarse:min-w-11`,
        gap: SQUARE_SIZES.medium,
      },
      large: { item: SQUARE_SIZES.large, gap: SQUARE_SIZES.large },
    },
  },
});

/** The texts of the buttons for a screen reader. */
export interface PaginationLabels {
  page: (page: number) => string;
  first: string;
  previous: string;
  next: string;
  last: string;
}

const LABELS: PaginationLabels = {
  page: (page) => `Page ${page}`,
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
};

// The arrows point along the reading direction, so a right-to-left layout mirrors them.
const ICONS = {
  first: <FirstPageIcon className="rtl:-scale-x-100" />,
  previous: <ChevronLeftIcon className="rtl:-scale-x-100" />,
  next: <ChevronRightIcon className="rtl:-scale-x-100" />,
  last: <LastPageIcon className="rtl:-scale-x-100" />,
} as const;

/** The props of `Pagination`. */
export interface PaginationProps
  extends Styled<
    Omit<ComponentProps<"nav">, "onChange" | "children">,
    "root" | "list" | "item" | "gap"
  > {
  /** The current page, from 1. */
  page: number;
  /** The number of pages. */
  count: number;
  onChange: (page: number) => void;
  /** The number of pages on each side of the current one. */
  siblingCount?: number;
  /** The number of pages at each end. */
  boundaryCount?: number;
  showFirstButton?: boolean;
  showLastButton?: boolean;
  disabled?: boolean;
  color?: Color;
  size?: "small" | "medium" | "large";
  labels?: Partial<PaginationLabels>;
}

/** The numbers of the pages of a list. For a table, use `TablePagination`. */
export default function Pagination(inProps: PaginationProps) {
  const {
    page,
    count,
    onChange,
    siblingCount = 1,
    boundaryCount = 1,
    showFirstButton = false,
    showLastButton = false,
    disabled = false,
    color = "primary",
    size = "medium",
    labels,
    className,
    classes,
    ...props
  } = useThemeProps("Pagination", inProps);
  const slot = useSlotClasses(
    "Pagination",
    styles,
    { className, classes },
    { color, size, disabled },
  );
  const texts = { ...LABELS, ...labels };

  const shared = { page, count, disabled, onChange, className: slot.item };

  function renderButton(target: number, label: string, content: ReactNode) {
    const button = { ...shared, target, label, content };
    return <PaginationButton key={label} {...button} />;
  }

  return (
    <nav aria-label="Pagination" {...props} className={slot.root}>
      <ul className={slot.list}>
        {showFirstButton
          ? renderButton(page === 1 ? 0 : 1, texts.first, ICONS.first)
          : null}
        {renderButton(page - 1, texts.previous, ICONS.previous)}
        {getPaginationItems({ page, count, siblingCount, boundaryCount }).map(
          (item) =>
            typeof item === "number" ? (
              renderButton(item, texts.page(item), item)
            ) : (
              <li key={item} aria-hidden="true" className={slot.gap}>
                <MoreIcon />
              </li>
            ),
        )}
        {renderButton(page + 1, texts.next, ICONS.next)}
        {showLastButton
          ? renderButton(
              page === count ? count + 1 : count,
              texts.last,
              ICONS.last,
            )
          : null}
      </ul>
    </nav>
  );
}

/** One button of `Pagination`, for a page number or for a step to another page. */
function PaginationButton({
  target,
  label,
  content,
  page,
  count,
  disabled,
  onChange,
  className,
}: {
  target: number;
  label: string;
  content: ReactNode;
  page: number;
  count: number;
  disabled: boolean;
  onChange: (page: number) => void;
  className: string;
}) {
  return (
    <li>
      <ButtonBase
        aria-label={label}
        aria-current={content === page ? "page" : undefined}
        disabled={disabled || target < 1 || target > count}
        // An arrow keeps the focus on the last page, where a press disables it.
        focusableWhenDisabled={!disabled}
        onClick={() => {
          if (target !== page) onChange(target);
        }}
        className={className}
      >
        {content}
      </ButtonBase>
    </li>
  );
}
