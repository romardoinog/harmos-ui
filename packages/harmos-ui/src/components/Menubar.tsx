import { createContext, type ReactNode, useContext, useMemo } from "react";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";

import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { type Placement } from "../utils/getPlacement";
import { useDirection } from "./DirectionProvider";
import Menu from "./Menu";

const styles = createStyles({
  slots: {
    // The corner of a menu plus the padding and the border, so both curves run parallel.
    root: "flex w-fit max-w-full gap-1 overflow-x-auto rounded-[calc(var(--radius-xl)+(0.25rem+var(--default-border-width))*var(--corner-scale,1))] border border-edge bg-card p-1",
  },
  variants: {
    orientation: {
      horizontal: { root: "items-center" },
      vertical: { root: "flex-col" },
    },
  },
});

interface BarState {
  /** An open menu closes when the whole bar gets disabled. */
  isDisabled: boolean;
  isVertical: boolean;
}

/** What each menu knows about its bar. */
const BarContext = createContext<BarState>({
  isDisabled: false,
  isVertical: false,
});

/** The props of `Menubar`. */
export type MenubarProps = Styled<BaseMenubar.Props, "root">;

/** A row of menus, as in a desktop app. It holds one `MenubarMenu` per menu. */
export default function Menubar(inProps: MenubarProps) {
  const {
    orientation = "horizontal",
    className,
    classes,
    ...props
  } = useThemeProps("Menubar", inProps);
  const slot = useSlotClasses(
    "Menubar",
    styles,
    { className, classes },
    { orientation },
  );
  const isDisabled = props.disabled === true;
  const isVertical = orientation === "vertical";
  const bar = useMemo(
    () => ({ isDisabled, isVertical }),
    [isDisabled, isVertical],
  );
  return (
    <BarContext value={bar}>
      <BaseMenubar {...props} orientation={orientation} className={slot.root} />
    </BarContext>
  );
}

const menuStyles = createStyles({
  slots: {
    root: "inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3 text-sm font-(weight:--label-weight) whitespace-nowrap outline-none hover:bg-ink/6 focus-visible:bg-ink/8 data-disabled:pointer-events-none data-disabled:opacity-50 data-popup-open:bg-ink/8 pointer-coarse:min-h-11 [&>svg:not([class*='size-'])]:size-4 [&>svg]:shrink-0",
  },
});

/** The props of `MenubarMenu`. */
export interface MenubarMenuProps {
  label: ReactNode;
  /** The `MenuItem`s of the menu. */
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  classes?: SlotClasses<"root">;
}

/** One menu of a `Menubar`. */
export function MenubarMenu(inProps: MenubarMenuProps) {
  const { label, children, disabled, className, classes } = useThemeProps(
    "MenubarMenu",
    inProps,
  );
  const bar = useContext(BarContext);
  const isRtl = useDirection() === "rtl";
  // Without a value, the theme and the default of `Menu` decide.
  let placement: Placement | undefined;
  // Below its button, the menu would cover the next menus of a column.
  if (bar.isVertical) placement = isRtl ? "left-start" : "right-start";
  const slot = useSlotClasses(
    "MenubarMenu",
    menuStyles,
    { className, classes },
    {},
  );
  return (
    <Menu
      disabled={bar.isDisabled || disabled}
      placement={placement}
      trigger={
        <button type="button" className={slot.root}>
          {label}
        </button>
      }
    >
      {children}
    </Menu>
  );
}
