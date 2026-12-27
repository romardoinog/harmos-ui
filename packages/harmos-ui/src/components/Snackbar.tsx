import { type ReactNode, useMemo } from "react";
import { Toast } from "@base-ui/react/toast";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import Alert, { type Severity } from "./Alert";
import Button from "./Button";

const styles = createStyles({
  slots: {
    root: "fixed z-60 flex w-[calc(100vw-1.5rem)] flex-col gap-2 outline-none sm:w-96",
    // The message follows the finger while a person swipes it away.
    toast:
      "translate-x-(--toast-swipe-movement-x) translate-y-(--toast-swipe-movement-y) rounded-2xl bg-overlay shadow-(--popup-shadow) overlay-filter transition-[opacity,translate] duration-200 data-limited:hidden data-starting-style:translate-y-3 data-starting-style:opacity-0 data-ending-style:opacity-0 data-swiping:transition-none motion-reduce:transition-none",
  },
  variants: {
    vertical: {
      top: { root: "top-[max(0.75rem,env(safe-area-inset-top))] sm:top-6" },
      bottom: {
        root: "bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex-col-reverse sm:bottom-6",
      },
    },
    horizontal: {
      left: { root: "left-3 sm:left-6" },
      center: { root: "left-1/2 -translate-x-1/2" },
      right: { root: "right-3 sm:right-6" },
    },
  },
});

interface SnackbarData {
  severity: Severity;
  action: { label: string; onClick: () => void } | null;
}

/** What a snackbar shows. */
export interface SnackbarOptions {
  message: ReactNode;
  severity?: Severity;
  /** A button in the message, for example "Undo". It closes the message too. */
  action?: { label: string; onClick: () => void } | null;
  /** The time until the message leaves, in milliseconds. 0 keeps it until the person closes it. */
  autoHideDuration?: number;
}

/** The props of `SnackbarProvider`. */
export interface SnackbarProviderProps {
  children: ReactNode;
  anchorOrigin?: {
    vertical: "top" | "bottom";
    horizontal: "left" | "center" | "right";
  };
  /** The most messages to show at once. */
  maxSnack?: number;
  closeLabel?: string;
  className?: string;
  classes?: SlotClasses<"root" | "toast">;
}

/** Shows the messages of `useSnackbar`. Put it once around the app. */
export default function SnackbarProvider(inProps: SnackbarProviderProps) {
  const {
    children,
    anchorOrigin = { vertical: "bottom", horizontal: "left" },
    maxSnack = 3,
    closeLabel = "Close",
    className,
    classes,
  } = useThemeProps("Snackbar", inProps);
  const slot = useSlotClasses(
    "Snackbar",
    styles,
    { className, classes },
    { ...anchorOrigin },
  );
  return (
    <Toast.Provider limit={maxSnack}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className={slot.root}>
          <SnackbarList toastClass={slot.toast} closeLabel={closeLabel} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function SnackbarList({
  toastClass,
  closeLabel,
}: {
  toastClass: string;
  closeLabel: string;
}) {
  const { toasts, close } = Toast.useToastManager<SnackbarData>();
  return toasts.map((toast) => {
    const action = toast.data?.action ?? null;
    return (
      <Toast.Root key={toast.id} toast={toast} className={toastClass}>
        <Toast.Content>
          {/* The toast itself tells a screen reader, so the alert has no role. */}
          <Alert
            role="presentation"
            severity={toast.data?.severity ?? "info"}
            closeLabel={closeLabel}
            onClose={() => close(toast.id)}
            action={
              action == null ? null : (
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => {
                    action.onClick();
                    close(toast.id);
                  }}
                >
                  {action.label}
                </Button>
              )
            }
          >
            <Toast.Description render={<div />} />
          </Alert>
        </Toast.Content>
      </Toast.Root>
    );
  });
}

/**
 * Returns the functions that show and close a message. It works inside a `SnackbarProvider`.
 *
 * @example
 * const { enqueueSnackbar } = useSnackbar();
 * enqueueSnackbar({ message: "Saved", severity: "success" });
 */
export function useSnackbar() {
  const { add, close } = Toast.useToastManager<SnackbarData>();
  return useMemo(
    () => ({
      /** Shows a message and returns its id. */
      enqueueSnackbar: ({
        message,
        severity = "info",
        action = null,
        autoHideDuration = 5000,
      }: SnackbarOptions) =>
        add({
          description: message,
          timeout: autoHideDuration,
          priority: severity === "error" ? "high" : "low",
          data: { severity, action },
        }),
      /** Closes the message with this id, or every message without one. */
      closeSnackbar: close,
    }),
    [add, close],
  );
}
