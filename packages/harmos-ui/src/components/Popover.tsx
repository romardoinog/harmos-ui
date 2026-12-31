import { type ReactElement, type ReactNode } from "react";
import { Popover as BasePopover } from "@base-ui/react/popover";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { POPUP } from "../utils/classes";
import getPlacement, { type Placement } from "../utils/getPlacement";
import ignoreClosingClick from "../utils/ignoreClosingClick";

const styles = createStyles({
  slots: {
    root: `${POPUP} max-h-(--available-height) max-w-(--available-width) overflow-y-auto p-4 text-sm`,
  },
});

/** The props of `Popover`. */
export interface PopoverProps {
  /** The button that opens the popover. Leave it out if the app sets `open` and `anchorEl`. */
  trigger?: ReactElement | null;
  open?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
  /** The element that the popover stands at, if there is no `trigger`. */
  anchorEl?: Element | null;
  placement?: Placement;
  /** The name of the window for a screen reader. */
  "aria-label"?: string;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

/** A small window at a button, for a few details or a short form. It takes the focus. */
export default function Popover(inProps: PopoverProps) {
  const {
    trigger = null,
    open,
    onClose,
    onOpen,
    anchorEl,
    placement = "bottom-start",
    "aria-label": label,
    children,
    className,
    classes,
  } = useThemeProps("Popover", inProps);
  const slot = useSlotClasses(
    "Popover",
    styles,
    { className, classes },
    { placement },
  );
  return (
    <BasePopover.Root
      open={open}
      onOpenChange={(isOpen, details) => {
        if (isOpen) {
          onOpen?.();
          return;
        }
        if (trigger == null) ignoreClosingClick(details, anchorEl);
        onClose?.();
      }}
    >
      {trigger == null ? null : <BasePopover.Trigger render={trigger} />}
      <BasePopover.Portal>
        <BasePopover.Positioner
          {...getPlacement(placement)}
          anchor={anchorEl}
          sideOffset={6}
          className="z-50"
        >
          <BasePopover.Popup aria-label={label} className={slot.root}>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
