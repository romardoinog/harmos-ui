import { type ComponentProps, type ReactNode } from "react";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import isBlank from "../utils/isBlank";

const styles = createStyles({
  slots: {
    // The inherited alignment puts the bubbles of a `Message` with `align="end"` at the end,
    // so each `Bubble` in it needs no `align`.
    root: "flex w-fit max-w-[80%] min-w-0 flex-col [align-items:inherit]",
    content: "max-w-full min-w-0 text-sm wrap-anywhere",
    reactions:
      "relative mx-2 -mt-2 flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border border-line bg-card px-1.5 py-0.5 text-xs text-ink",
  },
  variants: {
    variant: {
      filled: {
        content: "rounded-2xl bg-(--tone) px-4 py-2.5 text-(--on-tone)",
      },
      soft: {
        content: "rounded-2xl bg-(--tone-text)/8 px-4 py-2.5 text-ink",
      },
      outlined: {
        content: "rounded-2xl border border-(--tone-text) px-4 py-2.5 text-ink",
      },
      text: { content: "py-1 text-ink", reactions: "mx-0 mt-1" },
    },
    align: {
      start: {},
      end: { root: "ms-auto items-end" },
    },
  },
  compoundVariants: [
    // The neutral tone is the text colour. A full line in it would stand out more than an error.
    {
      when: { variant: "outlined", color: "secondary" },
      classes: { content: "border-(--tone-text)/45" },
    },
  ],
});

/** The props of `Bubble`. */
export interface BubbleProps
  extends Styled<ComponentProps<"div">, "root" | "content" | "reactions"> {
  variant?: "filled" | "soft" | "outlined" | "text";
  color?: Color;
  /** The side of the chat: `end` for the messages of the person who reads. */
  align?: "start" | "end";
  /** Shown over the lower edge, for example emojis with a count. */
  reactions?: ReactNode;
}

/** The box around the text of one chat message. */
export default function Bubble(inProps: BubbleProps) {
  const {
    variant = "soft",
    color = "secondary",
    align = "start",
    reactions = null,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Bubble", inProps);
  const slot = useSlotClasses(
    "Bubble",
    styles,
    { className, classes },
    { variant, color, align },
  );
  return (
    <div {...props} className={slot.root}>
      <div className={slot.content}>{children}</div>
      {isBlank(reactions) ? null : (
        <div className={slot.reactions}>{reactions}</div>
      )}
    </div>
  );
}

/** Bubbles of one person, close together. */
export const BubbleGroup = createPart(
  "BubbleGroup",
  "div",
  "flex w-full min-w-0 flex-col gap-1 [align-items:inherit]",
);
