import { type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";

import { BACKDROP } from "../utils/classes";
import joinClasses from "../utils/joinClasses";

/** The props of `Modal`. */
export interface ModalProps {
  open: boolean;
  onClose?: () => void;
  /** The name of the window for a screen reader. */
  "aria-label": string;
  hideBackdrop?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * A window over the page with no look of its own. It keeps the focus inside and stops the page
 * from scrolling. For a finished window, use `Dialog`.
 */
export default function Modal({
  open,
  onClose,
  "aria-label": label,
  hideBackdrop = false,
  children,
  className,
}: ModalProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose?.();
      }}
    >
      <Dialog.Portal>
        {hideBackdrop ? null : (
          <Dialog.Backdrop forceRender className={`${BACKDROP} z-50`} />
        )}
        <Dialog.Popup
          aria-label={label}
          className={joinClasses(
            "fixed top-1/2 left-1/2 z-50 max-h-dvh max-w-full -translate-1/2 overflow-auto outline-none",
            className,
          )}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
