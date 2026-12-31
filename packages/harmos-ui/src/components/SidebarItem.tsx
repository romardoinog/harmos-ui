import { Children, type ReactNode, useContext, useId, useState } from "react";
import { type Button as BaseButton } from "@base-ui/react/button";
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";

import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import {
  COLLAPSIBLE_PANEL,
  ICON_SIZE,
  INNER_FOCUS_RING,
} from "../utils/classes";
import {
  SidebarIconOnlyContext,
  SidebarListContext,
  useSidebar,
} from "../utils/SidebarContext";
import Tooltip from "./Tooltip";

import { ChevronDownIcon } from "../utils/icons";

const LIST = "flex min-w-0 flex-col gap-0.5";

const CHEVRON =
  "shrink-0 text-base text-muted transition-transform group-aria-expanded/item:rotate-180 motion-reduce:transition-none";

const groupStyles = createStyles({
  slots: {
    root: "min-w-0 not-first:mt-4",
    label: "min-w-0 flex-1 truncate text-xs font-semibold text-muted",
  },
  variants: { isIconOnly: { true: { label: "sr-only" } } },
});

/** The props of `SidebarGroup`. */
export interface SidebarGroupProps {
  label?: ReactNode;
  /** Shown beside the label, for example an `IconButton`. The bar of icons hides it. */
  action?: ReactNode;
  /** The `SidebarItem`s. */
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "label">;
}

/** A list of `SidebarItem`s with a title. */
export function SidebarGroup(inProps: SidebarGroupProps) {
  const {
    label = null,
    action = null,
    children,
    className,
    classes,
  } = useThemeProps("SidebarGroup", inProps);
  const isIconOnly = useContext(SidebarIconOnlyContext);
  const slot = useSlotClasses(
    "SidebarGroup",
    groupStyles,
    { className, classes },
    { isIconOnly },
  );
  const labelId = useId();
  const hasAction = action != null && !isIconOnly;
  return (
    <div className={slot.root}>
      {label == null && !hasAction ? null : (
        <div className="flex items-center gap-2 ps-3 pe-1 pb-1">
          <span id={labelId} className={slot.label}>
            {label}
          </span>
          {hasAction ? action : null}
        </div>
      )}
      <ul
        aria-labelledby={label == null ? undefined : labelId}
        className={LIST}
      >
        <SidebarListContext value={true}>{children}</SidebarListContext>
      </ul>
    </div>
  );
}

const itemStyles = createStyles({
  slots: {
    // The ring stands inside, because the sidebar cuts what is outside its edge. The corner is the
    // one of a floating sidebar minus the padding and the border, so both curves run parallel.
    root: `group/item flex min-h-9 w-full min-w-0 items-center gap-3 rounded-[calc(var(--radius-3xl)-(0.5rem+var(--default-border-width))*var(--corner-scale,1))] px-3 py-1.5 text-start text-sm transition-colors hover:bg-ink/6 data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 motion-reduce:transition-none ${INNER_FOCUS_RING}`,
    icon: `shrink-0 text-xl text-muted ${ICON_SIZE}`,
    label: "min-w-0 flex-1 truncate",
    badge: "shrink-0 text-xs text-muted tabular-nums",
    list: `${LIST} ms-5.5 border-s border-line ps-2 ${COLLAPSIBLE_PANEL}`,
  },
  variants: {
    selected: {
      true: {
        root: "bg-ink/8 font-(weight:--label-weight) hover:bg-ink/10",
        icon: "text-ink",
      },
    },
    hasAction: { true: { root: "pe-11 pointer-coarse:pe-13" } },
    // The label stays in the page, because it is the name of the item for a screen reader.
    isIconOnly: { true: { label: "sr-only", badge: "hidden" } },
  },
});

/** The props of `SidebarItem`. */
export interface SidebarItemProps
  extends Styled<
    Omit<BaseButton.Props, "children">,
    "root" | "icon" | "label" | "badge" | "list"
  > {
  /** The only visible part in a sidebar that is closed to its icons. */
  icon?: ReactNode;
  label: ReactNode;
  /** A short text at the end, for example a number. */
  badge?: ReactNode;
  /** A control over the end of the item, for example an `IconButton` with the size `small`. */
  action?: ReactNode;
  /** Marks the item of the current page. */
  selected?: boolean;
  /** Makes the item a link. For the link of a router, use `render`. */
  href?: string;
  /** Inner `SidebarItem`s. A press on this item then opens and closes them. */
  children?: ReactNode;
  /** Shows the inner items from the start. */
  defaultOpen?: boolean;
}

/** One link or button of a `Sidebar`. Put the items in a `SidebarGroup`, so that they are one list. */
export default function SidebarItem(inProps: SidebarItemProps) {
  const {
    icon = null,
    label,
    badge = null,
    action = null,
    selected = false,
    href,
    render = href == null ? undefined : <a href={href} />,
    onClick,
    children = null,
    defaultOpen = false,
    className,
    classes,
    ...props
  } = useThemeProps("SidebarItem", inProps);
  const isIconOnly = useContext(SidebarIconOnlyContext);
  // `toArray` leaves out `false` and `null`, so `{isAdmin && <SidebarItem />}` can stay a plain link.
  const hasList = Children.toArray(children).length > 0;
  const { isExpanded, press, listProps } = useInnerList(hasList, defaultOpen);
  const hasAction = action != null && !isIconOnly;
  const slot = useSlotClasses(
    "SidebarItem",
    itemStyles,
    { className, classes },
    { selected, disabled: props.disabled, hasAction, isIconOnly },
  );
  const button = (
    <ButtonBase
      {...props}
      {...listProps}
      render={render}
      aria-current={selected ? "page" : undefined}
      onClick={(event) => {
        onClick?.(event);
        press();
      }}
      className={slot.root}
    >
      {icon == null ? null : <span className={slot.icon}>{icon}</span>}
      <span className={slot.label}>{label}</span>
      {badge == null ? null : <span className={slot.badge}>{badge}</span>}
      {listProps == null || isIconOnly ? null : (
        <ChevronDownIcon className={CHEVRON} />
      )}
    </ButtonBase>
  );
  return (
    <Row
      isExpanded={isExpanded}
      action={hasAction ? action : null}
      list={hasList ? children : null}
      listClass={slot.list}
    >
      {/* An empty title shows no tooltip. Without the wrapper, the item loses its focus when the bar closes. */}
      <Tooltip title={isIconOnly ? label : ""} placement="right">
        {button}
      </Tooltip>
    </Row>
  );
}

/** Opens and closes the inner items. A press on an item without them closes the drawer of a phone. */
function useInnerList(hasList: boolean, defaultOpen: boolean) {
  const { isPhone, setOpen } = useSidebar();
  const isIconOnly = useContext(SidebarIconOnlyContext);
  const [isListOpen, setIsListOpen] = useState(defaultOpen);
  // The bar of icons has no room for the inner items.
  const isExpanded = hasList && isListOpen && !isIconOnly;
  const press = () => {
    if (hasList) {
      setIsListOpen(!isExpanded);
      if (isIconOnly) setOpen(true);
    } else if (isPhone) {
      setOpen(false);
    }
  };
  const listProps = hasList ? { "aria-expanded": isExpanded } : null;
  return { isExpanded, press, listProps };
}

interface RowProps {
  isExpanded: boolean;
  action: ReactNode;
  /** The inner items. */
  list: ReactNode;
  listClass: string;
  /** The button or link of the item. */
  children: ReactNode;
}

/**
 * The `li` of an item: its button, the action over the end of the button, and the inner items.
 * HTML allows a `li` only in a list, so an item outside a group brings its own `ul`.
 */
function Row({ isExpanded, action, list, listClass, children }: RowProps) {
  const isInList = useContext(SidebarListContext);
  const row = (
    <BaseCollapsible.Root open={isExpanded} render={<li className="min-w-0" />}>
      <div className="relative">
        {children}
        {action == null ? null : (
          <div className="absolute inset-y-0 end-1 grid place-items-center">
            {action}
          </div>
        )}
      </div>
      {list == null ? null : (
        <BaseCollapsible.Panel render={<ul />} className={listClass}>
          <SidebarListContext value={true}>{list}</SidebarListContext>
        </BaseCollapsible.Panel>
      )}
    </BaseCollapsible.Root>
  );
  return isInList ? row : <ul className={LIST}>{row}</ul>;
}
