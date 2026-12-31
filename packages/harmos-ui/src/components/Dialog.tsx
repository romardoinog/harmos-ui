import { type ReactElement, type ReactNode } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type SlotClasses, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { HEADING } from "../utils/classes";
import { DIALOG_STYLES } from "../utils/dialogStyles";

const styles = createStyles({
  slots: DIALOG_STYLES.slots,
  variants: {
    ...DIALOG_STYLES.variants,
    fullScreen: {
      true: {
        viewport: "p-0 sm:p-0",
        root: "h-full rounded-none border-0 sm:max-w-none",
      },
    },
  },
});

/** The props of `Dialog`. */
export interface DialogProps {
  /** The button that opens the dialog. Leave it out if the app sets `open` itself. */
  trigger?: ReactElement | null;
  open?: boolean;
  defaultOpen?: boolean;
  /** Runs when the person closes the dialog: with Escape, the backdrop or a `DialogClose`. */
  onClose?: () => void;
  onOpen?: () => void;
  /** Keeps the dialog open on a click on the backdrop, for example for a form. */
  disableBackdropClose?: boolean;
  maxWidth?: "xs" | "sm" | "md" | "lg" | "xl";
  fullScreen?: boolean;
  children: ReactNode;
  className?: string;
  classes?: SlotClasses<"root" | "backdrop" | "viewport">;
}

/** A window over the page. It holds a `DialogTitle`, a `DialogContent` and `DialogActions`. */
export default function Dialog(inProps: DialogProps) {
  const {
    trigger = null,
    open,
    defaultOpen,
    onClose,
    onOpen,
    disableBackdropClose = false,
    maxWidth = "sm",
    fullScreen = false,
    children,
    className,
    classes,
  } = useThemeProps("Dialog", inProps);
  const slot = useSlotClasses(
    "Dialog",
    styles,
    { className, classes },
    { maxWidth, fullScreen },
  );
  return (
    <BaseDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      disablePointerDismissal={disableBackdropClose}
      onOpenChange={(isOpen) => (isOpen ? onOpen?.() : onClose?.())}
    >
      {trigger == null ? null : <BaseDialog.Trigger render={trigger} />}
      <BaseDialog.Portal>
        {/* Without `forceRender`, a dialog inside another window has no backdrop. */}
        <BaseDialog.Backdrop forceRender className={slot.backdrop} />
        <BaseDialog.Viewport className={slot.viewport}>
          <BaseDialog.Popup className={slot.root}>{children}</BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

const titleStyles = createStyles({
  slots: { root: `px-(--overlay-padding) pt-6 pb-2 text-lg ${HEADING}` },
});

/** The props of `DialogTitle`. */
export type DialogTitleProps = Styled<BaseDialog.Title.Props, "root">;

/** The title of a `Dialog`. It is the name of the dialog for a screen reader. */
export function DialogTitle(inProps: DialogTitleProps) {
  const { className, classes, ...props } = useThemeProps(
    "DialogTitle",
    inProps,
  );
  const slot = useSlotClasses(
    "DialogTitle",
    titleStyles,
    { className, classes },
    {},
  );
  return <BaseDialog.Title {...props} className={slot.root} />;
}

const textStyles = createStyles({ slots: { root: "text-sm text-muted" } });

/** The props of `DialogContentText`. */
export type DialogContentTextProps = Styled<
  BaseDialog.Description.Props,
  "root"
>;

/** The text of a `Dialog`. A screen reader reads it after the title. */
export function DialogContentText(inProps: DialogContentTextProps) {
  const { className, classes, ...props } = useThemeProps(
    "DialogContentText",
    inProps,
  );
  const slot = useSlotClasses(
    "DialogContentText",
    textStyles,
    { className, classes },
    {},
  );
  return <BaseDialog.Description {...props} className={slot.root} />;
}

/** The main part of a `Dialog`. It scrolls if it is higher than the screen. */
export const DialogContent = createPart(
  "DialogContent",
  "div",
  "min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--overlay-padding) py-2",
);

/** The buttons of a `Dialog`. They fill the width on a phone. */
export const DialogActions = createPart(
  "DialogActions",
  "div",
  "flex flex-wrap justify-end gap-2 px-(--overlay-padding) pt-4 pb-6 max-sm:[&>*]:flex-1",
);

/** Closes the `Dialog` around it. Pass the button as `render`: `<DialogClose render={<Button />}>Cancel</DialogClose>`. */
export const DialogClose = BaseDialog.Close;
