import { type ComponentProps } from "react";
import { Group, type Layout, Panel, Separator } from "react-resizable-panels";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FOCUS_RING } from "../utils/classes";
import { useDirection } from "./DirectionProvider";

/** The smallest size in pixels that grabs a handle, for a finger and for a mouse. */
const TOUCH_SIZE = { coarse: 44, fine: 10 };

const groupStyles = createStyles({ slots: { root: "size-full min-w-0" } });

/** The props of `ResizableGroup`. */
export interface ResizableGroupProps
  extends Styled<Omit<ComponentProps<"div">, "id" | "onChange">, "root"> {
  /** `horizontal` puts the panels side by side. */
  orientation?: "horizontal" | "vertical";
  /** Receives the size of each panel in percent, by the `id` of the panel, after each resize. */
  onChange?: (layout: Layout) => void;
}

/**
 * Panels that a person resizes. It holds `ResizablePanel`s with a `ResizableHandle` between them.
 * It fills its parent, so give the parent a height, or this group a class such as `h-96`.
 */
export default function ResizableGroup(inProps: ResizableGroupProps) {
  const {
    orientation = "horizontal",
    onChange,
    className,
    classes,
    style,
    ref,
    ...props
  } = useThemeProps("ResizableGroup", inProps);
  const slot = useSlotClasses(
    "ResizableGroup",
    groupStyles,
    { className, classes },
    { orientation },
  );
  // The library counts from the left only, so a drag would go the wrong way in a right-to-left row.
  const isRtl = useDirection() === "rtl";
  return (
    <Group
      {...props}
      {...(isRtl ? { dir: "ltr" } : null)}
      elementRef={ref}
      orientation={orientation}
      resizeTargetMinimumSize={TOUCH_SIZE}
      onLayoutChanged={(layout, { isUserInteraction }) => {
        // The library also reports the first layout and a new window size.
        if (isUserInteraction) onChange?.(layout);
      }}
      className={slot.root}
      // Without these two, the inline size of the library wins over a class such as `h-96`.
      style={{ height: undefined, width: undefined, ...style }}
    />
  );
}
export { ResizableGroup };

const panelStyles = createStyles({ slots: { root: "min-w-0" } });

/** The props of `ResizablePanel`. The sizes are in percent of the group. */
export interface ResizablePanelProps
  extends Styled<Omit<ComponentProps<"div">, "onResize">, "root"> {
  /** The name of the panel in the layout that `onChange` receives. */
  id?: string;
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  /** Closes the panel if a person makes it much smaller than `minSize`. */
  collapsible?: boolean;
}

/** The library reads a plain number as pixels: `30` → `"30%"`. */
function toPercent(size: number | undefined) {
  return size === undefined ? undefined : `${size}%`;
}

/** One part of a `ResizableGroup`. */
export function ResizablePanel(inProps: ResizablePanelProps) {
  const { defaultSize, minSize, maxSize, className, classes, ref, ...props } =
    useThemeProps("ResizablePanel", inProps);
  const slot = useSlotClasses(
    "ResizablePanel",
    panelStyles,
    { className, classes },
    {},
  );
  // The group is always left-to-right, so the content of a panel gets its own direction back.
  const isRtl = useDirection() === "rtl";
  return (
    <Panel
      {...(isRtl ? { dir: "rtl" } : null)}
      {...props}
      elementRef={ref}
      defaultSize={toPercent(defaultSize)}
      minSize={toPercent(minSize)}
      maxSize={toPercent(maxSize)}
      className={slot.root}
    />
  );
}

const handleStyles = createStyles({
  slots: {
    // The line between two columns is vertical. The `after` box makes it wider for a finger only.
    root: `group/handle relative z-10 flex shrink-0 items-center justify-center bg-line transition-colors aria-[orientation=horizontal]:h-px aria-[orientation=vertical]:w-px data-[separator=active]:bg-ink/60 data-[separator=disabled]:pointer-events-none data-[separator=hover]:bg-ink/40 pointer-coarse:after:absolute pointer-coarse:aria-[orientation=horizontal]:after:inset-x-0 pointer-coarse:aria-[orientation=horizontal]:after:-inset-y-5.5 pointer-coarse:aria-[orientation=vertical]:after:-inset-x-5.5 pointer-coarse:aria-[orientation=vertical]:after:inset-y-0 motion-reduce:transition-none ${FOCUS_RING}`,
    // The group cuts what stands outside its edge. Beside a closed panel, the value of the handle
    // is 0 or 100, and the grip moves by 3px to the inner side.
    grip: "shrink-0 rounded-xs border border-field bg-card group-aria-[orientation=horizontal]/handle:h-1.5 group-aria-[orientation=horizontal]/handle:w-8 group-aria-[orientation=vertical]/handle:h-8 group-aria-[orientation=vertical]/handle:w-1.5 group-aria-[orientation=horizontal]/handle:group-aria-[valuenow=0]/handle:translate-y-0.75 group-aria-[orientation=horizontal]/handle:group-aria-[valuenow=100]/handle:-translate-y-0.75 group-aria-[orientation=vertical]/handle:group-aria-[valuenow=0]/handle:translate-x-0.75 group-aria-[orientation=vertical]/handle:group-aria-[valuenow=100]/handle:-translate-x-0.75",
  },
});

/** The props of `ResizableHandle`. */
export interface ResizableHandleProps
  extends Styled<
    Omit<
      ComponentProps<"div">,
      // The library sets its own `onFocus` and `onBlur`, so those of an app would never run.
      "id" | "role" | "tabIndex" | "children" | "onFocus" | "onBlur"
    >,
    "root" | "grip"
  > {
  /** Shows a small bar on the line, so that a person sees where to pull. */
  withGrip?: boolean;
  disabled?: boolean;
}

/** The line between two `ResizablePanel`s. A person pulls it, or moves it with the arrow keys. */
export function ResizableHandle(inProps: ResizableHandleProps) {
  const {
    withGrip = false,
    "aria-label": label = "Resize",
    className,
    classes,
    ref,
    ...props
  } = useThemeProps("ResizableHandle", inProps);
  const slot = useSlotClasses(
    "ResizableHandle",
    handleStyles,
    { className, classes },
    { withGrip },
  );
  return (
    <Separator
      {...props}
      elementRef={ref}
      aria-label={label}
      className={slot.root}
    >
      {withGrip ? <span aria-hidden="true" className={slot.grip} /> : null}
    </Separator>
  );
}
