import { type ReactNode } from "react";
import { Menu as BaseMenu } from "@base-ui/react/menu";

import createStyles from "../theme/createStyles";
import { type Color, type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { ICON_SIZE } from "../utils/classes";
import Fab from "./Fab";

import { PlusIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "group/dial fixed end-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 sm:end-6 sm:bottom-6",
    icon: `transition-transform group-data-popup-open/dial:rotate-45 motion-reduce:transition-none ${ICON_SIZE}`,
    // A scroll area cuts what stands outside it, so `p-3` holds the shadows of the actions. `-m-3`
    // and the extra 1.5rem of height cancel the padding, so the actions keep their place.
    actions:
      "-m-3 flex max-h-[calc(var(--available-height)+1.5rem)] scroll-py-3 flex-col items-end gap-2 overflow-y-auto overscroll-contain p-3 outline-none transition-[opacity,translate] duration-150 data-starting-style:translate-y-2 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
  },
});

/** The props of `SpeedDial`. */
export interface SpeedDialProps {
  /** The name of the button for a screen reader. */
  "aria-label": string;
  icon?: ReactNode;
  color?: Color;
  /** The `SpeedDialAction`s. */
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "icon" | "actions">;
}

/** A floating button that opens a few actions above it. */
export default function SpeedDial(inProps: SpeedDialProps) {
  const {
    "aria-label": label,
    icon = <PlusIcon />,
    color = "primary",
    children,
    className,
    classes,
  } = useThemeProps("SpeedDial", inProps);
  const slot = useSlotClasses(
    "SpeedDial",
    styles,
    { className, classes },
    { color },
  );
  return (
    <BaseMenu.Root modal={false}>
      <BaseMenu.Trigger
        aria-label={label}
        render={<Fab color={color} className={slot.root} />}
      >
        <span className={slot.icon}>{icon}</span>
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner
          side="top"
          align="end"
          sideOffset={12}
          // The actions stay above the button. Where the room is too low, they scroll.
          collisionAvoidance={{ side: "none" }}
          // The layer of every popup, so that the actions show over a dialog too.
          className="z-50"
        >
          <BaseMenu.Popup className={slot.actions}>{children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

const actionStyles = createStyles({
  slots: {
    root: "group/action flex cursor-default items-center gap-3 rounded-2xl outline-none select-none",
    label:
      "rounded-xl border border-line bg-card px-3 py-1.5 text-sm font-(weight:--label-weight) shadow-sm",
    icon: `circle grid size-11 place-items-center border border-line bg-card text-xl shadow-md group-data-highlighted/action:bg-line ${ICON_SIZE}`,
  },
});

/** The props of `SpeedDialAction`. */
export interface SpeedDialActionProps
  extends Styled<
    Omit<BaseMenu.Item.Props, "children" | "label">,
    "root" | "label" | "icon"
  > {
  icon: ReactNode;
  /** The text beside the icon. */
  label: string;
}

/** One action of a `SpeedDial`. */
export function SpeedDialAction(inProps: SpeedDialActionProps) {
  const { icon, label, className, classes, ...props } = useThemeProps(
    "SpeedDialAction",
    inProps,
  );
  const slot = useSlotClasses(
    "SpeedDialAction",
    actionStyles,
    { className, classes },
    {},
  );
  return (
    <BaseMenu.Item {...props} className={slot.root}>
      <span className={slot.label}>{label}</span>
      <span aria-hidden="true" className={slot.icon}>
        {icon}
      </span>
    </BaseMenu.Item>
  );
}
