import { type ComponentProps, type ReactNode } from "react";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { ICON_SIZE } from "../utils/classes";
import IconButton from "./IconButton";

import {
  CloseIcon,
  ErrorIcon,
  InfoIcon,
  SuccessIcon,
  WarningIcon,
} from "../utils/icons";

const styles = createStyles({
  slots: {
    root: "flex w-full items-start gap-3 rounded-2xl border border-transparent px-4 py-3 text-sm",
    icon: `mt-px shrink-0 text-lg text-(--tone-text) ${ICON_SIZE}`,
    message: "min-w-0 flex-1",
    // The negative margin keeps an alert of one line as high as its text and its padding. The
    // close button is 32px high for a mouse and 44px for a finger.
    action:
      "-my-1 -me-1.5 flex shrink-0 items-center gap-1 pointer-coarse:-my-3",
  },
  variants: {
    variant: {
      // Ink text on a light tint: the tone itself has too little contrast there.
      standard: {
        root: "border-(color:--color-control-edge,transparent) bg-(--tone-text)/12 text-ink",
      },
      outlined: {
        root: "border-(color:--color-control-edge,color-mix(in_oklab,var(--tone-text)_60%,transparent)) text-ink",
      },
      filled: {
        root: "border-(color:--color-control-edge,transparent) bg-(--tone) text-(--on-tone)",
        icon: "text-(--on-tone)",
      },
    },
  },
});

const ICONS = {
  success: SuccessIcon,
  info: InfoIcon,
  warning: WarningIcon,
  error: ErrorIcon,
} as const;

/** How serious a message is. */
export type Severity = keyof typeof ICONS;

/** The props of `Alert`. */
export interface AlertProps
  extends Styled<
    ComponentProps<"div">,
    "root" | "icon" | "message" | "action"
  > {
  severity?: Severity;
  variant?: "standard" | "outlined" | "filled";
  /** Another icon, or null for none. */
  icon?: ReactNode;
  /** Shown at the end, for example a small `Button`. */
  action?: ReactNode;
  /** Adds a button that closes the message. */
  onClose?: (() => void) | null;
  /** The name of that button for a screen reader. */
  closeLabel?: string;
}

/** A message about the result of an action or the state of a page. */
export default function Alert(inProps: AlertProps) {
  const {
    severity = "success",
    variant = "standard",
    icon,
    action = null,
    onClose = null,
    closeLabel = "Close",
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Alert", inProps);
  const slot = useSlotClasses(
    "Alert",
    styles,
    { className, classes },
    { severity, variant, color: severity },
  );
  const SeverityIcon = ICONS[severity];
  return (
    // An error interrupts a screen reader. Any other message waits for its turn.
    <div
      role={severity === "error" ? "alert" : "status"}
      {...props}
      className={slot.root}
    >
      {icon === null ? null : (
        <span className={slot.icon}>{icon ?? <SeverityIcon />}</span>
      )}
      <div className={slot.message}>{children}</div>
      {action == null && onClose == null ? null : (
        <div className={slot.action}>
          {action}
          {onClose == null ? null : (
            <IconButton
              size="small"
              color="inherit"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <CloseIcon />
            </IconButton>
          )}
        </div>
      )}
    </div>
  );
}

/** The title inside an `Alert`. */
export const AlertTitle = createPart(
  "AlertTitle",
  "div",
  "mb-0.5 font-semibold",
);
