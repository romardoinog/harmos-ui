import { Children, type ReactNode, useRef } from "react";
import { NavigationMenu as BaseNavigationMenu } from "@base-ui/react/navigation-menu";

import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import {
  ICON_SIZE,
  INNER_FOCUS_RING,
  POPUP,
  POPUP_ITEM_CORNER,
} from "../utils/classes";

import { ChevronDownIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "group/navigation min-w-0 max-w-full",
    // More items than the screen is wide scroll sideways.
    list: "flex max-w-full gap-1",
    popup: `${POPUP} relative h-(--popup-height) max-h-(--available-height) w-(--popup-width) max-w-(--available-width) transition-[opacity,scale,width,height] duration-200`,
  },
  variants: {
    orientation: {
      horizontal: {
        list: "items-center overflow-x-auto [scrollbar-width:none]",
      },
      vertical: { list: "flex-col" },
    },
  },
});

/** Where the panel stands. If a phone has no room beside a vertical menu, the panel goes below the item. */
const PANEL_PLACEMENTS = {
  horizontal: { side: "bottom", align: "start" },
  vertical: {
    side: "inline-end",
    align: "start",
    collisionAvoidance: { fallbackAxisSide: "end" },
  },
} as const;

/** In milliseconds. A click this soon after a hover is part of the same move of the pointer. */
const SAME_MOVE = 500;

/**
 * Keeps a panel open if a person moves to its item and clicks at once. The hover already swaps
 * the panel, so without this the click would close it again.
 */
function useSteadyClick(): BaseNavigationMenu.Root.Props["onValueChange"] {
  const hoverTime = useRef(Number.NEGATIVE_INFINITY);
  return (value, details) => {
    const { timeStamp } = details.event;
    if (value != null && details.reason === "trigger-hover") {
      hoverTime.current = timeStamp;
    } else if (
      value == null &&
      details.reason === "trigger-press" &&
      timeStamp - hoverTime.current < SAME_MOVE
    ) {
      details.cancel();
    }
  };
}

/** The props of `NavigationMenu`. */
export interface NavigationMenuProps {
  /** The `NavigationMenuItem`s. */
  children: ReactNode;
  /** The name of the menu for a screen reader, for example "Main". */
  "aria-label"?: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  classes?: SlotClasses<"root" | "list" | "popup">;
}

/** The main menu of a website: links, and buttons that open a panel of links. */
export default function NavigationMenu(inProps: NavigationMenuProps) {
  const {
    children,
    "aria-label": label,
    orientation = "horizontal",
    className,
    classes,
  } = useThemeProps("NavigationMenu", inProps);
  const slot = useSlotClasses(
    "NavigationMenu",
    styles,
    { className, classes },
    { orientation },
  );
  const keepOpen = useSteadyClick();
  return (
    <BaseNavigationMenu.Root
      onValueChange={keepOpen}
      aria-label={label}
      orientation={orientation}
      data-orientation={orientation}
      className={slot.root}
    >
      <BaseNavigationMenu.List className={slot.list}>
        {children}
      </BaseNavigationMenu.List>
      <BaseNavigationMenu.Portal>
        {/* The `before` box fills the gap to the item, so the panel stays open while the pointer crosses it. */}
        <BaseNavigationMenu.Positioner
          {...PANEL_PLACEMENTS[orientation]}
          sideOffset={6}
          collisionPadding={12}
          className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-200 before:absolute before:-inset-1.5 data-instant:transition-none motion-reduce:transition-none"
        >
          <BaseNavigationMenu.Popup className={slot.popup}>
            <BaseNavigationMenu.Viewport className="relative size-full overflow-hidden rounded-[inherit]" />
          </BaseNavigationMenu.Popup>
        </BaseNavigationMenu.Positioner>
      </BaseNavigationMenu.Portal>
    </BaseNavigationMenu.Root>
  );
}

const itemStyles = createStyles({
  slots: {
    root: `flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-(weight:--label-weight) whitespace-nowrap text-muted transition-colors hover:bg-ink/6 hover:text-ink data-popup-open:bg-ink/6 data-popup-open:text-ink group-data-[orientation=vertical]/navigation:w-full pointer-coarse:min-h-11 motion-reduce:transition-none [&>svg:not([class*='size-'])]:size-4 [&>svg]:shrink-0 ${INNER_FOCUS_RING}`,
    // Beside a vertical menu the panel opens at the side, so the arrow points there.
    icon: `shrink-0 text-base transition-transform duration-200 group-data-[orientation=horizontal]/navigation:data-popup-open:rotate-180 group-data-[orientation=vertical]/navigation:ms-auto group-data-[orientation=vertical]/navigation:-rotate-90 rtl:group-data-[orientation=vertical]/navigation:rotate-90 motion-reduce:transition-none ${ICON_SIZE}`,
    content:
      "grid max-h-(--available-height) w-max min-w-56 max-w-[min(var(--available-width),40rem)] gap-0.5 overflow-y-auto overscroll-contain p-1.5 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
  },
  variants: { active: { true: { root: "bg-ink/8 text-ink" } } },
});

/** The props of `NavigationMenuItem`. */
export interface NavigationMenuItemProps {
  label: ReactNode;
  /** The address that the item links to. An item with `children` is a button and ignores it. */
  href?: string;
  /** Marks the item of the page that the person is on. */
  active?: boolean;
  /** The link of a router, for example `<RouterLink to="/tenants" />`. */
  render?: BaseNavigationMenu.Link.Props["render"];
  /** What the panel shows, for example `NavigationMenuLink`s. With it, the item is a button. */
  children?: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "icon" | "content">;
}

/** One item of a `NavigationMenu`: a link, or a button that opens a panel with its children. */
export function NavigationMenuItem(inProps: NavigationMenuItemProps) {
  const {
    label,
    href,
    active = false,
    render,
    children = null,
    className,
    classes,
  } = useThemeProps("NavigationMenuItem", inProps);
  const slot = useSlotClasses(
    "NavigationMenuItem",
    itemStyles,
    { className, classes },
    { active },
  );
  // `toArray` leaves out `false` and `null`, so a condition that is off makes no empty panel.
  if (Children.toArray(children).length === 0) {
    return (
      <BaseNavigationMenu.Item className="shrink-0">
        <BaseNavigationMenu.Link
          href={href}
          active={active}
          render={render}
          className={slot.root}
        >
          {label}
        </BaseNavigationMenu.Link>
      </BaseNavigationMenu.Item>
    );
  }
  return (
    <BaseNavigationMenu.Item className="shrink-0">
      <BaseNavigationMenu.Trigger
        // Not `page`: the button opens a panel and is not a link to the page itself.
        aria-current={active ? "true" : undefined}
        className={slot.root}
      >
        {label}
        <BaseNavigationMenu.Icon className={slot.icon}>
          <ChevronDownIcon />
        </BaseNavigationMenu.Icon>
      </BaseNavigationMenu.Trigger>
      <BaseNavigationMenu.Content className={slot.content}>
        {children}
      </BaseNavigationMenu.Content>
    </BaseNavigationMenu.Item>
  );
}

const linkStyles = createStyles({
  slots: {
    root: `flex min-h-11 min-w-0 items-start gap-2 ${POPUP_ITEM_CORNER} px-3 py-2.5 text-sm text-ink transition-colors hover:bg-ink/6 motion-reduce:transition-none ${INNER_FOCUS_RING}`,
    icon: `mt-px shrink-0 text-lg text-muted ${ICON_SIZE}`,
    title: "block font-(weight:--label-weight)",
    description: "mt-0.5 block text-muted",
  },
  variants: { active: { true: { root: "bg-ink/8" } } },
});

/** The props of `NavigationMenuLink`. */
export interface NavigationMenuLinkProps
  extends Styled<
    Omit<BaseNavigationMenu.Link.Props, "title" | "children" | "closeOnClick">,
    "root" | "icon" | "title" | "description"
  > {
  title: ReactNode;
  /** Shown below the title, for example what the page is for. */
  description?: ReactNode;
  icon?: ReactNode;
}

/** One link in the panel of a `NavigationMenuItem`. A click on it closes the panel. */
export function NavigationMenuLink(inProps: NavigationMenuLinkProps) {
  const {
    title,
    description = null,
    icon = null,
    className,
    classes,
    ...props
  } = useThemeProps("NavigationMenuLink", inProps);
  const slot = useSlotClasses(
    "NavigationMenuLink",
    linkStyles,
    { className, classes },
    { active: props.active === true },
  );
  return (
    // The router of an app changes the page without a reload, so the panel must close itself.
    <BaseNavigationMenu.Link {...props} closeOnClick className={slot.root}>
      {icon == null ? null : <span className={slot.icon}>{icon}</span>}
      <span className="min-w-0">
        <span className={slot.title}>{title}</span>
        {description == null ? null : (
          <span className={slot.description}>{description}</span>
        )}
      </span>
    </BaseNavigationMenu.Link>
  );
}
