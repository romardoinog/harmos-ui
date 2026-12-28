import { type ReactElement, type ReactNode } from "react";
import { PreviewCard } from "@base-ui/react/preview-card";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { POPUP } from "../utils/classes";
import getPlacement, { type Placement } from "../utils/getPlacement";

const styles = createStyles({
  slots: {
    root: `${POPUP} max-h-(--available-height) w-72 max-w-(--available-width) overflow-y-auto p-4 text-sm`,
  },
});

/** The props of `HoverCard`. */
export interface HoverCardProps {
  /** The link that the card belongs to. */
  trigger: ReactElement;
  placement?: Placement;
  /** The wait before the card opens, in milliseconds. */
  enterDelay?: number;
  /**
   * The wait before the card closes after the pointer leaves, in milliseconds. If the focus leaves
   * the link, the card closes at once.
   */
  leaveDelay?: number;
  open?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root">;
}

/**
 * A preview of the page behind a link, on hover and on focus. A touch screen has no hover, so
 * show nothing here that the page behind the link lacks.
 */
export default function HoverCard(inProps: HoverCardProps) {
  const {
    trigger,
    placement = "bottom",
    enterDelay = 500,
    leaveDelay = 200,
    open,
    onOpen,
    onClose,
    children,
    className,
    classes,
  } = useThemeProps("HoverCard", inProps);
  const slot = useSlotClasses(
    "HoverCard",
    styles,
    { className, classes },
    { placement },
  );
  return (
    <PreviewCard.Root
      open={open}
      onOpenChange={(isOpen) => (isOpen ? onOpen?.() : onClose?.())}
    >
      <PreviewCard.Trigger
        delay={enterDelay}
        closeDelay={leaveDelay}
        render={trigger}
      />
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          {...getPlacement(placement)}
          sideOffset={6}
          className="z-50"
        >
          <PreviewCard.Popup className={slot.root}>
            {children}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
