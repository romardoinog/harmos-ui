import { type ReactNode, type Ref } from "react";
import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { INNER_FOCUS_RING } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: "relative flex min-h-0 w-full min-w-0 flex-col",
    // The ring stands inside, because a parent often cuts what is outside a scroll area.
    viewport: `min-h-0 flex-1 overscroll-contain rounded-[inherit] ${INNER_FOCUS_RING}`,
    scrollbar:
      "pointer-events-none flex touch-none select-none p-0.5 opacity-0 transition-opacity data-hovering:pointer-events-auto data-hovering:opacity-100 data-scrolling:pointer-events-auto data-scrolling:opacity-100 data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=vertical]:w-2.5 motion-reduce:transition-none",
    thumb:
      "rounded-xs bg-ink/30 hover:bg-ink/45 data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full",
  },
});

/** The props of `ScrollArea`. */
export interface ScrollAreaProps {
  /** The directions that have a scrollbar. */
  orientation?: "vertical" | "horizontal" | "both";
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "viewport" | "scrollbar" | "thumb">;
  /** Gives the element that scrolls, for example to read or set its position. */
  viewportRef?: Ref<HTMLDivElement>;
}

/** A box that scrolls, with a thin scrollbar on hover and while it scrolls. Give it a height. */
export default function ScrollArea(inProps: ScrollAreaProps) {
  const {
    orientation = "vertical",
    children,
    className,
    classes,
    viewportRef,
  } = useThemeProps("ScrollArea", inProps);
  const slot = useSlotClasses(
    "ScrollArea",
    styles,
    { className, classes },
    { orientation },
  );
  const isVertical = orientation === "vertical";
  return (
    <BaseScrollArea.Root className={slot.root}>
      <BaseScrollArea.Viewport ref={viewportRef} className={slot.viewport}>
        {/* Base UI lets the content grow sideways. A vertical area needs its width for `truncate`. */}
        <BaseScrollArea.Content style={isVertical ? { minWidth: 0 } : {}}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {orientation === "horizontal" ? null : (
        <BaseScrollArea.Scrollbar className={slot.scrollbar}>
          <BaseScrollArea.Thumb className={slot.thumb} />
        </BaseScrollArea.Scrollbar>
      )}
      {isVertical ? null : (
        <BaseScrollArea.Scrollbar
          orientation="horizontal"
          className={slot.scrollbar}
        >
          <BaseScrollArea.Thumb className={slot.thumb} />
        </BaseScrollArea.Scrollbar>
      )}
      <BaseScrollArea.Corner />
    </BaseScrollArea.Root>
  );
}
