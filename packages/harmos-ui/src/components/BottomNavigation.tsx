import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
} from "react";
import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { ICON_SIZE } from "../utils/classes";

const NavigationContext = createContext<{
  value: string | null;
  onChange: ((value: string) => void) | null;
}>({ value: null, onChange: null });

const styles = createStyles({
  slots: {
    // The padding keeps the bar clear of the home line of a phone.
    root: "fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)]",
  },
  // A z-index also works on a static child of a flex box, so `static` must reset it.
  variants: { position: { fixed: {}, static: { root: "static z-auto" } } },
});

/** The props of `BottomNavigation`. */
export interface BottomNavigationProps
  extends Styled<Omit<ComponentProps<"nav">, "onChange">, "root"> {
  /** The name of the screen that is open. */
  value: string | null;
  onChange?: (value: string) => void;
  color?: Color;
  position?: "fixed" | "static";
}

/** The main screens of an app at the bottom of a phone. Use three to five actions. */
export default function BottomNavigation(inProps: BottomNavigationProps) {
  const {
    value,
    onChange = null,
    color = "primary",
    position = "fixed",
    className,
    classes,
    ...props
  } = useThemeProps("BottomNavigation", inProps);
  const slot = useSlotClasses(
    "BottomNavigation",
    styles,
    { className, classes },
    { color, position },
  );
  return (
    <NavigationContext value={{ value, onChange }}>
      <nav {...props} className={slot.root} />
    </NavigationContext>
  );
}

const actionStyles = createStyles({
  slots: {
    root: "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-2 text-xs font-(weight:--label-weight) text-muted outline-none transition-colors focus-visible:bg-ink/8 data-disabled:pointer-events-none data-disabled:opacity-50 aria-[current=page]:text-(--tone-text)",
    // `flex` keeps the label at the same height with a `Badge` around the icon.
    icon: `flex text-2xl ${ICON_SIZE}`,
    label: "max-w-full truncate",
  },
});

/** The props of `BottomNavigationAction`. */
export interface BottomNavigationActionProps
  extends Styled<
    Omit<BaseButton.Props, "value" | "children">,
    "root" | "icon" | "label"
  > {
  /** The name of the screen that the action opens. */
  value: string;
  label: ReactNode;
  icon: ReactNode;
}

/** One screen of a `BottomNavigation`. For a link, pass `render={<a href="…" />}`. */
export function BottomNavigationAction(inProps: BottomNavigationActionProps) {
  const { value, label, icon, onClick, className, classes, ...props } =
    useThemeProps("BottomNavigationAction", inProps);
  const slot = useSlotClasses(
    "BottomNavigationAction",
    actionStyles,
    { className, classes },
    {},
  );
  const navigation = useContext(NavigationContext);
  return (
    <ButtonBase
      {...props}
      aria-current={navigation.value === value ? "page" : undefined}
      onClick={(event) => {
        onClick?.(event);
        navigation.onChange?.(value);
      }}
      className={slot.root}
    >
      <span className={slot.icon}>{icon}</span>
      <span className={slot.label}>{label}</span>
    </ButtonBase>
  );
}
