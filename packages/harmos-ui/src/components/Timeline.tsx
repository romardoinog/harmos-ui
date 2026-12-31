import { type ComponentProps, type ReactNode } from "react";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

/** Events in the order of time. Its children are `TimelineItem`s. */
const Timeline = createPart(
  "Timeline",
  "ol",
  "flex w-full min-w-0 flex-col",
  // Safari with VoiceOver reads a list without numbers as no list, so the role is explicit.
  "list",
);
export default Timeline;

const styles = createStyles({
  slots: {
    root: "flex min-w-0 gap-3 text-sm",
    opposite: "w-24 shrink-0 pt-0.5 text-end text-xs text-muted",
    // `group-last` would also hide the lines of a `Timeline` inside the last event of another one.
    line: "flex flex-col items-center gap-1.5 after:w-px after:flex-1 after:bg-line [li:last-child>&]:after:hidden",
    dot: "circle mt-1.5 grid shrink-0 place-items-center",
    content: "min-w-0 flex-1 pb-6 [li:last-child>&]:pb-0",
  },
  variants: {
    variant: {
      filled: { dot: "bg-(--tone) text-(--on-tone)" },
      outlined: {
        dot: "border-[length:max(2px,var(--default-border-width))] border-(--tone-text) text-(--tone-text)",
      },
    },
    hasIcon: {
      true: {
        opposite: "pt-2",
        dot: "mt-0 size-8 text-base",
        // The padding centres a line of 20px on the dot of 32px. The margin moves a title with
        // another line height up or down by half the difference: 28px → -4px. With `:where`, a
        // margin class of the app wins.
        content: "pt-1.5 [:where(&>:first-child)]:mt-[calc((1.25rem-1lh)/2)]",
      },
      false: { dot: "size-2.5" },
    },
  },
});

/** The props of `TimelineItem`. */
export interface TimelineItemProps
  extends Styled<
    ComponentProps<"li">,
    "root" | "opposite" | "line" | "dot" | "content"
  > {
  color?: Color;
  variant?: "filled" | "outlined";
  /** Shown in the dot. */
  icon?: ReactNode;
  /** Shown before the line, for example the time. */
  oppositeContent?: ReactNode;
}

/** One event of a `Timeline`. */
export function TimelineItem(inProps: TimelineItemProps) {
  const {
    color = "primary",
    variant = "filled",
    icon = null,
    oppositeContent = null,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("TimelineItem", inProps);
  const slot = useSlotClasses(
    "TimelineItem",
    styles,
    { className, classes },
    { color, variant, hasIcon: icon != null },
  );
  return (
    <li {...props} className={slot.root}>
      {oppositeContent == null ? null : (
        <div className={slot.opposite}>{oppositeContent}</div>
      )}
      <div aria-hidden="true" className={slot.line}>
        <span className={slot.dot}>{icon}</span>
      </div>
      <div className={slot.content}>{children}</div>
    </li>
  );
}
