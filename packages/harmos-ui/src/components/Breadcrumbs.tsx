import { Children, type ComponentProps, type ReactNode } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

import { ChevronRightIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "min-w-0 text-sm text-muted",
    list: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1",
    // The item cuts a long text, so the focus ring of its link stands inside the edge.
    item: "min-w-0 truncate last:text-ink [&>a]:focus-visible:-outline-offset-(--focus-width)",
    separator: "shrink-0 opacity-60",
  },
});

/** The props of `Breadcrumbs`. */
export interface BreadcrumbsProps
  extends Styled<
    ComponentProps<"nav">,
    "root" | "list" | "item" | "separator"
  > {
  /** Shown between the items. */
  separator?: ReactNode;
}

/** The way from the first page to this one. Its children are `Link`s, and the last one is a text. */
export default function Breadcrumbs(inProps: BreadcrumbsProps) {
  const {
    separator = <ChevronRightIcon className="rtl:-scale-x-100" />,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Breadcrumbs", inProps);
  const slot = useSlotClasses(
    "Breadcrumbs",
    styles,
    { className, classes },
    {},
  );
  const items = Children.toArray(children);
  const parts: Array<ReactNode> = [];
  for (let i = 0, len = items.length; i < len; i++) {
    if (i > 0) {
      parts.push(
        <li
          key={`separator-${i}`}
          aria-hidden="true"
          className={slot.separator}
        >
          {separator}
        </li>,
      );
    }
    parts.push(
      <li
        key={`item-${i}`}
        aria-current={i === len - 1 ? "page" : undefined}
        className={slot.item}
      >
        {items[i]}
      </li>,
    );
  }
  return (
    <nav aria-label="Breadcrumb" {...props} className={slot.root}>
      <ol className={slot.list}>{parts}</ol>
    </nav>
  );
}
