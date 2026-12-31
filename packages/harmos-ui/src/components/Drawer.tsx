import { type ReactElement, type ReactNode } from "react";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { BACKDROP } from "../utils/classes";
import { useDirection } from "./DirectionProvider";

const styles = createStyles({
  slots: {
    backdrop: `${BACKDROP} z-50`,
    viewport: "fixed inset-0 z-50 flex",
    // The panel follows the finger while a person swipes it away. Base UI writes `transform` in the
    // `style` during a swipe, and a `translate` class would move the panel a second time.
    root: "flex [transform:translate(var(--drawer-swipe-movement-x),var(--drawer-swipe-movement-y))] flex-col text-ink outline-none transition-[transform] duration-300 ease-out data-swiping:transition-none motion-reduce:transition-none",
    content:
      "min-h-0 flex-1 overflow-y-auto overscroll-contain p-(--drawer-padding)",
    handle: "mx-auto mt-3 h-1 w-10 shrink-0 rounded-xs bg-ink/20",
  },
  variants: {
    anchor: {
      left: {
        viewport: "justify-start",
        root: "h-full w-80 max-w-[85vw] rounded-e-3xl pt-[env(safe-area-inset-top)] data-starting-style:[transform:translateX(-100%)] data-ending-style:[transform:translateX(-100%)] rtl:data-starting-style:[transform:translateX(100%)] rtl:data-ending-style:[transform:translateX(100%)]",
      },
      right: {
        viewport: "justify-end",
        root: "h-full w-80 max-w-[85vw] rounded-s-3xl pt-[env(safe-area-inset-top)] data-starting-style:[transform:translateX(100%)] data-ending-style:[transform:translateX(100%)] rtl:data-starting-style:[transform:translateX(-100%)] rtl:data-ending-style:[transform:translateX(-100%)]",
      },
      top: {
        viewport: "items-start",
        root: "max-h-[85dvh] w-full rounded-b-3xl pt-[env(safe-area-inset-top)] data-starting-style:[transform:translateY(-100%)] data-ending-style:[transform:translateY(-100%)]",
      },
      bottom: {
        viewport: "items-end",
        root: "max-h-[85dvh] w-full rounded-t-3xl pb-[env(safe-area-inset-bottom)] data-starting-style:[transform:translateY(100%)] data-ending-style:[transform:translateY(100%)]",
      },
    },
    variant: {
      temporary: {
        root: "border-edge bg-overlay shadow-(--drawer-shadow) overlay-filter",
      },
      permanent: {
        root: "bg-card h-full max-w-none shrink-0 [transform:none] rounded-none border-edge shadow-none",
      },
    },
  },
  compoundVariants: [
    // The border of a temporary drawer is on the side that faces the page.
    {
      when: { variant: "temporary", anchor: "left" },
      classes: { root: "border-e-(length:--drawer-border-width)" },
    },
    {
      when: { variant: "temporary", anchor: "right" },
      classes: { root: "border-s-(length:--drawer-border-width)" },
    },
    {
      when: { variant: "temporary", anchor: "top" },
      classes: { root: "border-b-(length:--drawer-border-width)" },
    },
    {
      when: { variant: "temporary", anchor: "bottom" },
      classes: { root: "border-t-(length:--drawer-border-width)" },
    },
    {
      when: { variant: "permanent", anchor: "left" },
      classes: { root: "border-e" },
    },
    {
      when: { variant: "permanent", anchor: "right" },
      classes: { root: "border-s" },
    },
  ],
});

const SWIPE_DIRECTIONS = {
  left: "left",
  right: "right",
  top: "up",
  bottom: "down",
} as const;

/** The panel stands at the other side on a right-to-left page, so the swipe that closes it turns too. */
const RTL_SWIPE_DIRECTIONS = {
  ...SWIPE_DIRECTIONS,
  left: "right",
  right: "left",
} as const;

/** The props of `Drawer`. */
export interface DrawerProps {
  /** The button that opens the drawer. Leave it out if the app sets `open` itself. */
  trigger?: ReactElement | null;
  open?: boolean;
  defaultOpen?: boolean;
  /** Runs when the person closes the drawer: with a swipe, Escape or the backdrop. */
  onClose?: () => void;
  onOpen?: () => void;
  /**
   * The edge of the screen that the drawer comes from. `left` and `right` change places on a
   * right-to-left page.
   */
  anchor?: "left" | "right" | "top" | "bottom";
  /** `permanent` is a part of the page, for example a side menu on a wide screen. */
  variant?: "temporary" | "permanent";
  /** The name of the drawer for a screen reader. */
  "aria-label": string;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<
    "root" | "backdrop" | "viewport" | "content" | "handle"
  >;
}

/** A panel at an edge of the screen, for a menu or a filter. A swipe closes it. */
export default function Drawer(inProps: DrawerProps) {
  const {
    trigger = null,
    open,
    defaultOpen,
    onClose,
    onOpen,
    anchor = "left",
    variant = "temporary",
    "aria-label": label,
    children,
    className,
    classes,
  } = useThemeProps("Drawer", inProps);
  const slot = useSlotClasses(
    "Drawer",
    styles,
    { className, classes },
    { anchor, variant },
  );
  const isRtl = useDirection() === "rtl";
  const swipeDirections = isRtl ? RTL_SWIPE_DIRECTIONS : SWIPE_DIRECTIONS;
  if (variant === "permanent") {
    return (
      <aside aria-label={label} className={slot.root}>
        <div className={slot.content}>{children}</div>
      </aside>
    );
  }
  return (
    <BaseDrawer.Root
      open={open}
      defaultOpen={defaultOpen}
      swipeDirection={swipeDirections[anchor]}
      onOpenChange={(isOpen) => (isOpen ? onOpen?.() : onClose?.())}
    >
      {trigger == null ? null : <BaseDrawer.Trigger render={trigger} />}
      <BaseDrawer.Portal>
        {/* Without `forceRender`, a drawer inside another window has no backdrop. */}
        <BaseDrawer.Backdrop forceRender className={slot.backdrop} />
        <BaseDrawer.Viewport className={slot.viewport}>
          <BaseDrawer.Popup aria-label={label} className={slot.root}>
            {anchor === "bottom" ? (
              <div aria-hidden="true" className={slot.handle} />
            ) : null}
            <BaseDrawer.Content className={slot.content}>
              {children}
            </BaseDrawer.Content>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}

/** Closes the `Drawer` around it. Pass the button or link as `render`. */
export const DrawerClose = BaseDrawer.Close;
