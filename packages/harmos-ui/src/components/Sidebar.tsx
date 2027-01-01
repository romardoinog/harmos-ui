import { type ReactNode } from "react";

import useSidebarState from "../hooks/useSidebarState";
import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import {
  SidebarContext,
  SidebarIconOnlyContext,
  type SidebarState,
  useSidebar,
} from "../utils/SidebarContext";
import sidebarStyles from "../utils/sidebarStyles";
import Drawer from "./Drawer";
import IconButton, { type IconButtonBaseProps } from "./IconButton";

import { SidebarIcon } from "../utils/icons";

export { type SidebarState, useSidebar };

const providerStyles = createStyles({
  slots: { root: "group/sidebar flex min-h-dvh w-full min-w-0" },
});

/** The props of `SidebarProvider`. */
export interface SidebarProviderProps {
  /** Sets the state of the bar of a wide screen. The drawer of a phone keeps its own state. */
  open?: boolean;
  defaultOpen?: boolean;
  /** Receives the new state of the bar. The drawer of a phone keeps its own state. */
  onChange?: (open: boolean) => void;
  /** The letter that opens and closes the sidebar with Cmd or Ctrl. `null` switches it off. */
  shortcut?: string | null;
  /** A `Sidebar` and a `SidebarInset`. */
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

/** Holds the state of a `Sidebar`, and puts the sidebar and the main part side by side. */
export function SidebarProvider(inProps: SidebarProviderProps) {
  const {
    open,
    defaultOpen = true,
    onChange,
    shortcut = "b",
    children,
    className,
    classes,
  } = useThemeProps("SidebarProvider", inProps);
  const slot = useSlotClasses(
    "SidebarProvider",
    providerStyles,
    { className, classes },
    {},
  );
  const state = useSidebarState({ open, defaultOpen, onChange, shortcut });
  return (
    <SidebarContext value={state}>
      <div className={slot.root}>{children}</div>
    </SidebarContext>
  );
}

/** The props of `Sidebar`. */
export interface SidebarProps {
  /**
   * The edge of the page that the sidebar stands at. `left` and `right` change places on a
   * right-to-left page. It is `left` by default.
   */
  side?: "left" | "right";
  /** `floating` is a card beside the page. `inset` makes a card of the `SidebarInset`. */
  variant?: "sidebar" | "floating" | "inset";
  /** How it closes: out of the page, to a narrow bar of icons, or not at all. */
  collapsible?: "offcanvas" | "icon" | "none";
  /** Stays at the top while the content scrolls. */
  header?: ReactNode;
  /** Stays at the bottom while the content scrolls. */
  footer?: ReactNode;
  /** The `SidebarGroup`s. */
  children: ReactNode;
  /** The name of the sidebar for a screen reader. */
  "aria-label"?: string;
  /** For another width, pass `[--sidebar-width:20rem]`. */
  className?: string;
  classes?: SlotClasses<"root" | "header" | "content" | "footer">;
}

/** The side menu of an app. Below the `md` breakpoint, it is a drawer that starts closed. */
export default function Sidebar(inProps: SidebarProps) {
  const {
    side = "left",
    variant = "sidebar",
    collapsible = "offcanvas",
    header = null,
    footer = null,
    children,
    "aria-label": label = "Sidebar",
    className,
    classes,
  } = useThemeProps("Sidebar", inProps);
  const { isOpen, isPhone, setOpen } = useSidebar();
  const isClosed = !isPhone && !isOpen;
  const isIconOnly = isClosed && collapsible === "icon";
  const isHidden = isClosed && collapsible === "offcanvas";
  const slot = useSlotClasses(
    "Sidebar",
    sidebarStyles,
    { className, classes },
    { side, variant, collapsible, isPhone, isIconOnly, isHidden },
  );
  const parts = (
    <SidebarIconOnlyContext value={isIconOnly}>
      {header == null ? null : <div className={slot.header}>{header}</div>}
      <div className={slot.content}>{children}</div>
      {footer == null ? null : <div className={slot.footer}>{footer}</div>}
    </SidebarIconOnlyContext>
  );
  if (isPhone) {
    return (
      <Drawer
        open={isOpen}
        onClose={() => setOpen(false)}
        anchor={side}
        aria-label={label}
        className={slot.root}
        // The parts of a sidebar bring their own room, so `--drawer-padding` stays out.
        classes={{ content: "flex flex-col overflow-hidden p-0" }}
      >
        {parts}
      </Drawer>
    );
  }
  // The content keeps its full width while the bar moves, so that no text wraps on the way. An icon
  // bar on the right moves its inner edge, where the icons stand, so its content grows with it.
  const isFluid = isIconOnly || (collapsible === "icon" && side === "right");
  const width = isFluid ? "w-full" : "w-(--sidebar-width)";
  return (
    <aside
      aria-label={label}
      data-sidebar={variant}
      inert={isHidden}
      className={slot.root}
    >
      <div className={`flex min-h-0 flex-1 flex-col ${width}`}>{parts}</div>
    </aside>
  );
}

/** The main part of the page, beside a `Sidebar`. If the page has a `<main>` already, pass `render={<div />}`. */
export const SidebarInset = createPart(
  "SidebarInset",
  "main",
  "flex min-w-0 flex-1 flex-col md:group-has-data-[sidebar=inset]/sidebar:m-2 md:group-has-data-[sidebar=inset]/sidebar:rounded-3xl md:group-has-data-[sidebar=inset]/sidebar:border md:group-has-data-[sidebar=inset]/sidebar:border-line md:group-has-data-[sidebar=inset]/sidebar:bg-card",
);

const triggerStyles = createStyles({ slots: { root: "" } });

/** The props of `SidebarTrigger`. */
export type SidebarTriggerProps = IconButtonBaseProps;

/** The button that opens and closes the `Sidebar`. */
export function SidebarTrigger(inProps: SidebarTriggerProps) {
  const {
    "aria-label": label = "Toggle sidebar",
    children = <SidebarIcon className="rtl:-scale-x-100" />,
    onClick,
    className,
    classes,
    ...props
  } = useThemeProps("SidebarTrigger", inProps);
  const slot = useSlotClasses(
    "SidebarTrigger",
    triggerStyles,
    { className, classes },
    {},
  );
  const { isOpen, toggle } = useSidebar();
  return (
    <IconButton
      {...props}
      aria-label={label}
      aria-expanded={isOpen}
      onClick={(event) => {
        onClick?.(event);
        toggle();
      }}
      className={slot.root}
    >
      {children}
    </IconButton>
  );
}
