import { type ComponentProps, type ReactNode, useState } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING, ICON_SIZE } from "../utils/classes";
import CircularProgress from "./CircularProgress";

const styles = createStyles({
  slots: {
    // `[a&]` and `[button&]` match only if `render` makes the marker a link or a button.
    root: `flex min-w-0 items-center justify-center gap-1.5 text-center text-xs text-muted transition-colors motion-reduce:transition-none [a&]:hover:text-ink [button&]:hover:text-ink pointer-coarse:[a&]:min-h-11 pointer-coarse:[button&]:min-h-11 ${FOCUS_RING}`,
    icon: `inline-flex shrink-0 text-base ${ICON_SIZE}`,
    content: "min-w-0 wrap-anywhere",
  },
  variants: {
    variant: {
      text: { root: "w-full rounded-lg py-1" },
      outlined: {
        root: "mx-auto w-fit max-w-full rounded-xl border border-line px-3 py-1.5",
      },
      // The margins add to the gap, so the lines stand further away than the icon does.
      divider: {
        root: "w-full rounded-lg py-1 before:me-1.5 before:h-px before:min-w-4 before:flex-1 before:bg-line after:ms-1.5 after:h-px after:min-w-4 after:flex-1 after:bg-line",
      },
    },
  },
});

/** The props of `Marker`. */
export interface MarkerProps
  extends Styled<ComponentProps<"div">, "root" | "icon" | "content"> {
  /** `divider` draws a line on both sides of the text, for example around a date. */
  variant?: "text" | "outlined" | "divider";
  icon?: ReactNode;
  /**
   * Shows a spinner in place of the icon. From then on, a screen reader announces each new text, so
   * that it also tells the result.
   */
  loading?: boolean;
  /** Another element for the marker, for example `<a href="…" />`. */
  render?: useRender.RenderProp;
}

/** A line between the messages of a chat: a status, a note or a date. */
export default function Marker(inProps: MarkerProps) {
  const {
    variant = "text",
    icon = null,
    loading = false,
    render,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Marker", inProps);
  const slot = useSlotClasses(
    "Marker",
    styles,
    { className, classes },
    { variant, loading },
  );
  const [isLive, setLive] = useState(loading);
  if (loading && !isLive) setLive(true);
  const shownIcon = loading ? (
    <CircularProgress aria-hidden="true" color="inherit" size="1em" />
  ) : (
    icon
  );
  return useRender({
    render,
    props: {
      ...props,
      className: slot.root,
      children: (
        <>
          {shownIcon == null ? null : (
            <span className={slot.icon}>{shownIcon}</span>
          )}
          {/* On the root, the role would replace the one of a link or a button. */}
          <span role={isLive ? "status" : undefined} className={slot.content}>
            {children}
          </span>
        </>
      ),
    },
  });
}
