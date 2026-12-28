import { createContext, type ReactNode, useContext, useMemo } from "react";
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
    // The message follows the finger while a person swipes it away. Base UI writes `transform` in
    // the `style` during a swipe, and a `translate` class would move the message a second time.
    toast:
      "[transform:translate(var(--toast-swipe-movement-x),var(--toast-swipe-movement-y))] rounded-2xl bg-overlay shadow-(--popup-shadow) overlay-filter transition-[opacity,transform] duration-200 data-limited:hidden data-starting-style:[transform:translateY(0.75rem)] data-starting-style:opacity-0 data-ending-style:opacity-0 data-swiping:transition-none motion-reduce:transition-none",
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

interface SnackbarActions {
  /** Shows a message and returns its id. */
  enqueueSnackbar: (options: SnackbarOptions) => string;
  /** Closes the message with this id, or every message without one. */
  closeSnackbar: (id?: string) => void;
}

/**
 * Holds the functions of `useSnackbar`. The hook of Base UI also returns the list of messages, so
 * it renders its component again for each message. This context never changes.
 */
const SnackbarContext = createContext<SnackbarActions | null>(null);

/** The props of `SnackbarProvider`. */
export interface SnackbarProviderProps {
  children: ReactNode;
  anchorOrigin?: {
    vertical: "top" | "bottom";
    horizontal: "left" | "center" | "right";
  };
  /** The most messages to show at once. */
  maxSnack?: number;
  /**
   * The name of the button that closes a message, for a screen reader. It is "Close" by
   * default.
   */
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
      <SnackbarActionsProvider>{children}</SnackbarActionsProvider>
      <Toast.Portal>
        <Toast.Viewport className={slot.root}>
          <SnackbarList
            toastClass={slot.toast}
            closeLabel={closeLabel}
            swipeDirection={[
              anchorOrigin.vertical === "top" ? "up" : "down",
              anchorOrigin.horizontal === "left" ? "left" : "right",
            ]}
          />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

/** Gives the app the functions that show and close a message. */
function SnackbarActionsProvider({ children }: { children: ReactNode }) {
  const { add, close } = Toast.useToastManager<SnackbarData>();
  const actions = useMemo<SnackbarActions>(
    () => ({
      enqueueSnackbar: ({
        message,
        severity = "info",
        action = null,
        autoHideDuration = 5000,
      }) =>
        add({
          // The title names the toast, so a screen reader does not reach a dialog with no name.
          title: message,
          timeout: autoHideDuration,
          priority: severity === "error" ? "high" : "low",
          data: { severity, action },
        }),
      closeSnackbar: close,
    }),
    [add, close],
  );
  return <SnackbarContext value={actions}>{children}</SnackbarContext>;
}

function SnackbarList({
  toastClass,
  closeLabel,
  swipeDirection,
}: {
  toastClass: string;
  closeLabel: string;
  /** Towards the edges that the messages stand at. */
  swipeDirection: Toast.Root.Props["swipeDirection"];
}) {
  const { toasts, close } = Toast.useToastManager<SnackbarData>();
  return toasts.map((toast) => {
    const action = toast.data?.action ?? null;
    return (
      <Toast.Root
        key={toast.id}
        toast={toast}
        swipeDirection={swipeDirection}
        className={toastClass}
      >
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
            <Toast.Title render={<div />} />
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
export function useSnackbar(): SnackbarActions {
  const actions = useContext(SnackbarContext);
  if (actions == null) {
    throw new Error("useSnackbar must be used inside a SnackbarProvider.");
  }
  return actions;
}
