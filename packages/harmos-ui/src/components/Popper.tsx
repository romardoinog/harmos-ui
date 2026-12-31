import { type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";

import getPlacement, { type Placement } from "../utils/getPlacement";

/** The props of `Popper`. */
export interface PopperProps {
  open: boolean;
  /** The element that the content stands at. */
  anchorEl: Element | null;
  placement?: Placement;
  /** The room between the anchor and the content, in pixels. */
  offset?: number;
  children: ReactNode;
  className?: string;
}

/**
 * Keeps its children at an element, with no look and no focus of its own. It is the base for an
 * own floating part. For a finished one, use `Popover`, `Menu` or `Tooltip`.
 *
 * If a popper in a dialog is open and nothing has the focus, Escape does not close the dialog,
 * because Base UI gives the key to the newest layer only.
 */
export default function Popper({
  open,
  anchorEl,
  placement = "bottom",
  offset = 0,
  children,
  className,
}: PopperProps) {
  return (
    <Popover.Root
      open={open}
      // The app alone closes a popper. Without this, it would swallow the Escape of a dialog
      // around it.
      onOpenChange={(_, details) => {
        details.cancel();
        details.allowPropagation();
      }}
    >
      <Popover.Portal>
        <Popover.Positioner
          {...getPlacement(placement)}
          anchor={anchorEl}
          sideOffset={offset}
          // A tall content goes to the opposite side, but never beside the anchor, where it would cover
          // the parts around it. `--available-height` tells the content how much room it has.
          collisionAvoidance={{ fallbackAxisSide: "none" }}
          className="z-50"
        >
          <Popover.Popup
            initialFocus={false}
            finalFocus={false}
            role="presentation"
            className={className}
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
