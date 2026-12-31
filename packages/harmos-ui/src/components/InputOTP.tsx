import { type FocusEventHandler, Fragment, type Ref, useRef } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { OTPField } from "@base-ui/react/otp-field";

import useFormValue from "../hooks/useFormValue";
import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { CONTROL_SIZES } from "../utils/classes";
import { FieldFrame, type FieldProps } from "../utils/field";

const styles = createStyles({
  slots: {
    // The label and the help text have the 6px inset of the other fields, so their first letter
    // stands above the middle of the corner curve of the first code box. The 6px above and below
    // equal the gap between boxes.
    root: "group/field flex min-w-0 flex-col gap-1.5 data-disabled:opacity-60 w-full",
    label: "w-fit px-1.5 text-sm font-(weight:--label-weight)",
    group: "flex w-full min-w-0 items-center gap-1.5 rtl:justify-end",
    // The boxes shrink together, so a long code stays inside a narrow phone.
    box: "w-full min-w-0 flex-1 border border-field bg-field-fill text-center font-(weight:--label-weight) text-ink tabular-nums transition-colors outline-(--focus-color,var(--tone-text)) focus:border-(--tone-text) focus:outline-(length:--field-focus-width) group-data-invalid/field:border-stop group-data-invalid/field:outline-stop group-data-invalid/field:focus:border-stop motion-reduce:transition-none pointer-coarse:text-base",
    separator: "h-px w-2.5 shrink-0 bg-field",
    helperText: "px-1.5 text-xs text-muted data-invalid:text-stop",
  },
  variants: {
    // A fixed height keeps a box square, because the dot of a password is taller than a digit.
    size: {
      small: {
        box: `${CONTROL_SIZES.small} h-8 min-h-0 max-w-8 px-0 pointer-coarse:max-w-11`,
      },
      medium: {
        box: `${CONTROL_SIZES.medium} h-10 min-h-0 max-w-10 px-0 pointer-coarse:max-w-11`,
      },
      large: { box: `${CONTROL_SIZES.large} h-12 min-h-0 max-w-12 px-0` },
    },
    // The browser draws the dot of a password much smaller than a digit of the same font size.
    // It also draws the dot below the middle of the line, so the padding moves it up.
    mask: {
      true: { box: "pb-1.5 text-3xl leading-none pointer-coarse:text-3xl" },
    },
  },
  compoundVariants: [
    // The larger dot does not fit into the lower box.
    {
      when: { mask: true, size: "small" },
      classes: { box: "text-2xl leading-none" },
    },
  ],
});

/** The props of `InputOTP`. */
export interface InputOTPProps
  extends Omit<FieldProps, "variant" | "fullWidth" | "classes"> {
  /** The number of characters in the code. */
  length?: number;
  value?: string;
  defaultValue?: string;
  /** Receives the event and the code so far. */
  onChange?: (event: Event, value: string) => void;
  /**
   * Receives the code once every box is full, or after a paste of a full code. It does not run
   * again when a person changes one box of a full code.
   */
  onComplete?: (value: string) => void;
  /** Puts a line after each group of this many boxes. */
  groupSize?: number;
  /** Hides the characters, as a password field does. */
  mask?: boolean;
  /** The characters that the boxes accept. */
  characters?: "numeric" | "alphanumeric";
  name?: string;
  /** The id of the first box. */
  id?: string;
  /** Receives the first box. */
  ref?: Ref<HTMLInputElement>;
  /** Runs when the focus leaves the group of boxes. */
  onBlur?: FocusEventHandler<HTMLDivElement>;
  /** Moves the focus to the first box when the field appears. It is off by default. */
  autoFocus?: boolean;
  /** Names the group of boxes for a screen reader if it has no `label`. */
  "aria-label"?: string;
  /** Describes the group of boxes, next to the help text. */
  "aria-describedby"?: string;
  /** The name of each box for a screen reader. The first box has the index 1. */
  boxLabel?: (index: number, length: number) => string;
  classes?: SlotClasses<
    "root" | "label" | "group" | "box" | "separator" | "helperText"
  >;
}

const getBoxLabel = (index: number, length: number) =>
  `Digit ${index} of ${length}`;

/** A field for a one-time code, with one box per character. It accepts a pasted code too. */
export default function InputOTP(inProps: InputOTPProps) {
  const {
    label,
    helperText,
    error = false,
    disabled = false,
    required = false,
    color = "primary",
    size = "medium",
    className,
    classes,
    ...props
  } = useThemeProps("InputOTP", inProps);
  const slot = useSlotClasses(
    "InputOTP",
    styles,
    { className, classes },
    { color, size, error, disabled, mask: props.mask },
  );
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      // The frame asks for the classes of every field part, and a box is the input here.
      slot={{ ...slot, input: slot.box }}
      name={props.name}
    >
      <CodeControl {...props} required={required} slot={slot} />
    </FieldFrame>
  );
}

/** The part inside the frame: the group of boxes, and the code in them. */
function CodeControl({
  length = 6,
  value,
  defaultValue = "",
  onChange,
  onComplete,
  groupSize = length,
  characters = "numeric",
  id,
  ref,
  onBlur,
  autoFocus = false,
  "aria-label": ariaLabel = "Code",
  "aria-describedby": describedBy,
  boxLabel = getBoxLabel,
  slot,
  ...props
}: Omit<InputOTPProps, Exclude<keyof FieldProps, "required">> & {
  slot: Readonly<Record<"group" | "box" | "separator", string>>;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [code, setCode] = useFormValue(groupRef, value, defaultValue);
  return (
    // A code reads from left to right on a right-to-left page too. `dir` sets the order of the
    // boxes, and the provider sets the arrow keys.
    <DirectionProvider direction="ltr">
      <OTPField.Root
        {...props}
        ref={groupRef}
        // Base UI gives this id to the first box.
        id={id}
        dir="ltr"
        length={length}
        value={code}
        validationType={characters}
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        onValueChange={(next, details) => {
          setCode(next);
          onChange?.(details.event, next);
        }}
        onBlur={(event) => {
          // The blur of each box bubbles to the group, also if the focus goes to the next box.
          if (!event.currentTarget.contains(event.relatedTarget)) {
            onBlur?.(event);
          }
        }}
        onValueComplete={(full) => onComplete?.(full)}
        className={slot.group}
      >
        <Boxes
          firstBoxRef={ref}
          names={Array.from({ length }, (_, i) => boxLabel(i + 1, length))}
          groupSize={groupSize}
          autoFocus={autoFocus}
          slot={slot}
        />
      </OTPField.Root>
    </DirectionProvider>
  );
}

/** The boxes, with a line between two groups. */
function Boxes({
  firstBoxRef,
  names,
  groupSize,
  autoFocus,
  slot,
}: {
  firstBoxRef: Ref<HTMLInputElement> | undefined;
  names: ReadonlyArray<string>;
  groupSize: number;
  autoFocus: boolean;
  slot: Readonly<Record<"box" | "separator", string>>;
}) {
  return names.map((name, index) => (
    // A box is its position in the code, so the index is a stable key.
    <Fragment key={index}>
      {index > 0 && index % groupSize === 0 ? (
        <OTPField.Separator className={slot.separator} />
      ) : null}
      <OTPField.Input
        ref={index === 0 ? firstBoxRef : undefined}
        autoFocus={autoFocus && index === 0}
        className={slot.box}
        // Base UI drops an `aria-label` on the first box, but it keeps the props of the element.
        render={<input aria-label={name} aria-labelledby={undefined} />}
      />
    </Fragment>
  ));
}
