import { type ReactElement, type ReactNode } from "react";
import { Menu as BaseMenu } from "@base-ui/react/menu";

import createStyles from "../theme/createStyles";
import { type Color, type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { ICON_SIZE, POPUP_ITEM, POPUP_MENU } from "../utils/classes";
import getPlacement, { type Placement } from "../utils/getPlacement";
import ignoreClosingClick from "../utils/ignoreClosingClick";
import useCloseWhenDisabled from "../utils/useCloseWhenDisabled";

import { CheckIcon, ChevronRightIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: POPUP_MENU,
  },
});

/** The props of `Menu`. */
export interface MenuProps {
  /** The button that opens the menu. Leave it out if the app sets `open` and `anchorEl`. */
  trigger?: ReactElement | null;
  open?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
  /** The element that the menu stands at, if there is no `trigger`. */
  anchorEl?: Element | null;
  placement?: Placement;
  /** Keeps the menu closed, and dims its `trigger`. */
  disabled?: boolean;
  /** The name of the menu for a screen reader. Without it, the menu has the name of its `trigger`. */
  "aria-label"?: string;
  /**
   * The id of the element that names the menu for a screen reader, for example a heading. It wins
   * over `aria-label`.
   */
  "aria-labelledby"?: string;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

/** A list of actions that opens at a button. */
export default function Menu(inProps: MenuProps) {
  const {
    trigger = null,
    open,
    onClose,
    onOpen,
    anchorEl,
    placement = "bottom-start",
    disabled,
    "aria-label": label,
    "aria-labelledby": labelId,
    children,
    className,
    classes,
  } = useThemeProps("Menu", inProps);
  const closing = useCloseWhenDisabled(disabled);
  const slot = useSlotClasses(
    "Menu",
    styles,
    { className, classes },
    { placement },
  );
  return (
    <BaseMenu.Root
      // Without `open`, this is `undefined` and Base UI holds the state. `closing` closes that menu.
      open={open && disabled !== true}
      actionsRef={closing.actionsRef}
      disabled={disabled}
      onOpenChange={(isOpen, details) => {
        closing.onOpenChange(isOpen, details);
        if (details.isCanceled) return;
        if (isOpen) {
          onOpen?.();
          return;
        }
        if (trigger == null) ignoreClosingClick(details, anchorEl);
        onClose?.();
      }}
    >
      {trigger == null ? null : <BaseMenu.Trigger render={trigger} />}
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          {...getPlacement(placement)}
          anchor={anchorEl}
          sideOffset={6}
          className="z-50 outline-none"
        >
          <BaseMenu.Popup
            aria-label={label}
            // Base UI names the menu after the trigger. An `undefined` here would remove that name.
            {...(labelId == null ? null : { "aria-labelledby": labelId })}
            className={slot.root}
          >
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

const itemStyles = createStyles({
  slots: { root: POPUP_ITEM, icon: `shrink-0 text-lg text-muted ${ICON_SIZE}` },
  variants: {
    // A coloured item is for a serious action, for example "Delete" in the error colour.
    hasColor: {
      true: {
        root: "text-(--tone-text) data-highlighted:bg-(--tone-text)/12",
        icon: "text-(--tone-text)",
      },
    },
  },
});

/** The props of `MenuItem`. */
export interface MenuItemProps
  extends Styled<BaseMenu.Item.Props, "root" | "icon"> {
  icon?: ReactNode;
  color?: Color | null;
}

/** One action of a `Menu`. */
export function MenuItem(inProps: MenuItemProps) {
  const {
    icon = null,
    color = null,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("MenuItem", inProps);
  const slot = useSlotClasses(
    "MenuItem",
    itemStyles,
    { className, classes },
    { color, hasColor: color != null },
  );
  return (
    <BaseMenu.Item {...props} className={slot.root}>
      {icon == null ? null : <span className={slot.icon}>{icon}</span>}
      {children}
    </BaseMenu.Item>
  );
}

/** The props of `MenuCheckboxItem`. */
export interface MenuCheckboxItemProps
  extends Styled<
    Omit<BaseMenu.CheckboxItem.Props, "onCheckedChange" | "onChange">,
    "root" | "icon"
  > {
  /** Receives the event and the new state. The menu stays open. */
  onChange?: (event: Event, checked: boolean) => void;
}

/** An item of a `Menu` that a person ticks. */
export function MenuCheckboxItem(inProps: MenuCheckboxItemProps) {
  const { onChange, children, className, classes, ...props } = useThemeProps(
    "MenuCheckboxItem",
    inProps,
  );
  const slot = useSlotClasses(
    "MenuCheckboxItem",
    itemStyles,
    { className, classes },
    {},
  );
  return (
    <BaseMenu.CheckboxItem
      {...props}
      onCheckedChange={(checked, details) => onChange?.(details.event, checked)}
      className={slot.root}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {/* The indicator keeps its place, so the menu does not change its width. */}
      <BaseMenu.CheckboxItemIndicator
        keepMounted
        className={`${slot.icon} data-unchecked:invisible`}
      >
        <CheckIcon />
      </BaseMenu.CheckboxItemIndicator>
    </BaseMenu.CheckboxItem>
  );
}

/** The props of `SubMenu`. */
export interface SubMenuProps {
  /** The text of the item that opens the menu. */
  label: ReactNode;
  /** Shown before the label. */
  icon?: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  /** `icon` is the icon and the arrow at the end. */
  classes?: SlotClasses<"root" | "icon">;
}

/** An item of a `Menu` that opens a menu beside it. */
export function SubMenu(inProps: SubMenuProps) {
  const {
    label,
    icon = null,
    children,
    disabled,
    className,
    classes,
  } = useThemeProps("SubMenu", inProps);
  const slot = useSlotClasses(
    "SubMenu",
    itemStyles,
    { className, classes },
    {},
  );
  const popup = useSlotClasses("Menu", styles, {}, {});
  const closing = useCloseWhenDisabled(disabled);
  return (
    <BaseMenu.SubmenuRoot {...closing} disabled={disabled}>
      <BaseMenu.SubmenuTrigger
        className={`${slot.root} data-popup-open:bg-ink/8`}
      >
        {icon == null ? null : <span className={slot.icon}>{icon}</span>}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronRightIcon className={`${slot.icon} rtl:-scale-x-100`} />
      </BaseMenu.SubmenuTrigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={4} className="z-50 outline-none">
          <BaseMenu.Popup className={popup.root}>{children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.SubmenuRoot>
  );
}
