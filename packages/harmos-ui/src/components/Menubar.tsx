import { createContext, type ReactNode, useContext } from "react";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";

import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import Menu from "./Menu";

const styles = createStyles({
  slots: {
    // The corner of a menu plus the padding and the border, so both curves run parallel.
    root: "flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-[calc(var(--radius-xl)+(0.25rem+var(--default-border-width))*var(--corner-scale,1))] border border-edge bg-card p-1",
  },
});

/** Tells each menu that the whole bar is disabled, so that an open one closes. */
const BarDisabledContext = createContext(false);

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
  const slot = useSlotClasses("Menubar", styles, { className, classes }, {});
  return (
    <BarDisabledContext value={props.disabled === true}>
      <BaseMenubar {...props} orientation={orientation} className={slot.root} />
    </BarDisabledContext>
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
  const isBarDisabled = useContext(BarDisabledContext);
  const slot = useSlotClasses(
    "MenubarMenu",
    menuStyles,
    { className, classes },
    {},
  );
  return (
    <Menu
      disabled={isBarDisabled || disabled}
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
