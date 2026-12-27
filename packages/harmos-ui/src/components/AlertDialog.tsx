import { type ReactElement, type ReactNode } from "react";
import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { DIALOG_STYLES } from "../utils/dialogStyles";

const styles = createStyles(DIALOG_STYLES);

/** The props of `AlertDialog`. */
export interface AlertDialogProps {
  /** The button that opens the window. Leave it out if the app sets `open` itself. */
  trigger?: ReactElement | null;
  open?: boolean;
  defaultOpen?: boolean;
  /** Runs when the person closes the window: with Escape or a `DialogClose`. */
  onClose?: () => void;
  onOpen?: () => void;
  maxWidth?: "xs" | "sm" | "md";
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "backdrop" | "viewport">;
}

/**
 * A window that asks for a decision, for example before a delete. A press beside it does not
 * close it. It holds the same parts as a `Dialog`: `DialogTitle`, `DialogContent` and `DialogActions`.
 */
export default function AlertDialog(inProps: AlertDialogProps) {
  const {
    trigger = null,
    open,
    defaultOpen,
    onClose,
    onOpen,
    maxWidth = "xs",
    children,
    className,
    classes,
  } = useThemeProps("AlertDialog", inProps);
  const slot = useSlotClasses(
    "AlertDialog",
    styles,
    { className, classes },
    { maxWidth },
  );
  return (
    <BaseAlertDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(isOpen) => (isOpen ? onOpen?.() : onClose?.())}
    >
      {trigger == null ? null : <BaseAlertDialog.Trigger render={trigger} />}
      <BaseAlertDialog.Portal>
        {/* Without `forceRender`, a dialog inside another window has no backdrop. */}
        <BaseAlertDialog.Backdrop forceRender className={slot.backdrop} />
        <BaseAlertDialog.Viewport className={slot.viewport}>
          <BaseAlertDialog.Popup className={slot.root}>
            {children}
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  );
}
