import {
  Children,
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
} from "react";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

import { CheckIcon, ErrorIcon } from "../utils/icons";

interface StepperState {
  activeStep: number;
  orientation: "horizontal" | "vertical";
  doneLabel: string;
  errorLabel: string;
}

const StepperContext = createContext<StepperState & { index: number }>({
  activeStep: 0,
  orientation: "horizontal",
  doneLabel: "Done",
  errorLabel: "Error",
  index: 0,
});

const styles = createStyles({
  slots: { root: "flex w-full min-w-0" },
  variants: {
    orientation: {
      horizontal: { root: "items-start gap-2" },
      vertical: { root: "flex-col" },
    },
  },
});

/** The props of `Stepper`. */
export interface StepperProps extends Styled<ComponentProps<"ol">, "root"> {
  /** The current step, from 0. Each step before it is done. */
  activeStep: number;
  /** Use `vertical` on a phone, because the titles need the width. */
  orientation?: "horizontal" | "vertical";
  color?: Color;
  /** What a screen reader says in front of the title of a done step. */
  doneLabel?: string;
  /** What a screen reader says in front of the title of a step with an error. */
  errorLabel?: string;
}

/** Shows where a person is in a task of several steps. Its children are `Step`s. */
export default function Stepper(inProps: StepperProps) {
  const {
    activeStep,
    orientation = "horizontal",
    color = "primary",
    doneLabel = "Done",
    errorLabel = "Error",
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Stepper", inProps);
  const slot = useSlotClasses(
    "Stepper",
    styles,
    { className, classes },
    { orientation, color },
  );
  return (
    <ol {...props} className={slot.root}>
      {Children.toArray(children).map((step, index) => (
        <StepperContext
          // A step is its position, so the index is a stable key.
          key={index}
          value={{ activeStep, orientation, doneLabel, errorLabel, index }}
        >
          {step}
        </StepperContext>
      ))}
    </ol>
  );
}

const stepStyles = createStyles({
  slots: {
    root: "relative flex min-w-0 gap-3 text-sm",
    icon: "circle grid size-7 shrink-0 place-items-center border-[length:max(1.5px,var(--default-border-width))] border-field text-xs font-semibold text-muted tabular-nums",
    // `group-last` would also hide the lines of a `Stepper` inside the last step of another one.
    line: "bg-line [li:last-child>&]:hidden",
    // As high as the icon, so the title stands beside its middle with or without a second line.
    label: "block truncate leading-7 font-(weight:--label-weight) text-muted",
    optional: "block truncate text-xs text-muted",
    content: "pt-3 text-ink",
  },
  variants: {
    orientation: {
      horizontal: {
        root: "flex-1 items-start last:flex-none",
        line: "mt-3.5 h-px min-w-4 flex-1",
      },
      vertical: {
        root: "pb-6 last:pb-0",
        line: "absolute top-8 bottom-1 start-3.5 w-px",
      },
    },
    status: {
      done: {
        icon: "border-(--tone) bg-(--tone) text-(--on-tone)",
        line: "bg-(--tone)",
        label: "text-ink",
      },
      active: {
        icon: "border-(--tone) text-(--tone-text)",
        label: "text-ink",
      },
      todo: {},
      error: {
        icon: "border-stop text-base text-stop",
        label: "text-stop",
      },
    },
  },
});

/** The props of `Step`. */
export interface StepProps
  extends Styled<
    ComponentProps<"li">,
    "root" | "icon" | "line" | "label" | "optional" | "content"
  > {
  label: ReactNode;
  /** A second line below the title, for example "Optional". */
  optional?: ReactNode;
  error?: boolean;
  /** The content of the step. A vertical stepper shows it below the current title. */
  children?: ReactNode;
}

/** One step of a `Stepper`. */
export function Step(inProps: StepProps) {
  const {
    label,
    optional = null,
    error = false,
    children = null,
    className,
    classes,
    ...props
  } = useThemeProps("Step", inProps);
  const { activeStep, orientation, doneLabel, errorLabel, index } =
    useContext(StepperContext);
  let status: "done" | "active" | "todo" | "error" = "todo";
  if (error) status = "error";
  else if (index < activeStep) status = "done";
  else if (index === activeStep) status = "active";
  const slot = useSlotClasses(
    "Step",
    stepStyles,
    { className, classes },
    { orientation, status },
  );
  let icon: ReactNode = index + 1;
  // A screen reader skips the two icons, so a word says the state.
  let stateLabel: string | null = null;
  if (status === "done") {
    icon = <CheckIcon strokeWidth={3} />;
    stateLabel = doneLabel;
  } else if (status === "error") {
    icon = <ErrorIcon />;
    stateLabel = errorLabel;
  }
  const isActive = index === activeStep;
  return (
    <li
      aria-current={isActive ? "step" : undefined}
      {...props}
      className={slot.root}
    >
      <span className={slot.icon}>{icon}</span>
      {stateLabel == null ? null : (
        <span className="sr-only">{stateLabel}</span>
      )}
      <div
        className={orientation === "vertical" ? "min-w-0 flex-1" : "min-w-0"}
      >
        <span className={slot.label}>{label}</span>
        {optional == null ? null : (
          <span className={slot.optional}>{optional}</span>
        )}
        {orientation === "vertical" && isActive && children != null ? (
          <div className={slot.content}>{children}</div>
        ) : null}
      </div>
      <span aria-hidden="true" className={slot.line} />
    </li>
  );
}
