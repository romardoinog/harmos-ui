import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { Field } from "@base-ui/react/field";
import { Fieldset } from "@base-ui/react/fieldset";

import createPart from "../theme/createPart";
import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const controlStyles = createStyles({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    label: "text-sm font-(weight:--label-weight)",
    helperText: "text-xs text-muted data-invalid:text-stop",
  },
});

/** What a `FormControlLabel` reads from the `FormControl` around it. It is null without one. */
const FormControlContext = createContext<Readonly<{
  hasName: boolean;
  /** The checks of the group, for a choice with a field of its own. */
  checks: Pick<
    Field.Root.Props,
    "invalid" | "validate" | "validationMode" | "validationDebounceTime"
  >;
}> | null>(null);

/** The props of `FormControl`. */
export interface FormControlProps
  extends Styled<
    Omit<Field.Root.Props, "invalid">,
    "root" | "label" | "helperText"
  > {
  /** The name of the group, for example of a set of checkboxes. */
  label?: ReactNode;
  /** A short text below the group. With `error`, it says what is wrong. */
  helperText?: ReactNode;
  error?: boolean;
}

/**
 * Gives a group of controls one label, one help text and one error state. A choice with its own
 * `name` in a group without a `name` is a field of its own: `validate` runs for that choice alone and
 * receives its `true` or `false`, and `actionsRef`, `dirty` and `touched` do not reach it.
 */
export default function FormControl(inProps: FormControlProps) {
  const {
    label = null,
    helperText = null,
    error = false,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("FormControl", inProps);
  const slot = useSlotClasses(
    "FormControl",
    controlStyles,
    { className, classes },
    { error },
  );
  const hasName = props.name != null;
  const { validate, validationMode, validationDebounceTime } = props;
  const group = useMemo(
    () => ({
      hasName,
      checks: {
        invalid: error,
        validate,
        validationMode,
        validationDebounceTime,
      },
    }),
    [hasName, error, validate, validationMode, validationDebounceTime],
  );
  return (
    <Field.Root
      {...props}
      invalid={error}
      // The field disables the controls of Base UI only. A disabled `fieldset` disables a native
      // control and a button too.
      render={<Fieldset.Root disabled={props.disabled} />}
      className={slot.root}
    >
      {label == null ? null : (
        <Fieldset.Legend className={slot.label}>{label}</Fieldset.Legend>
      )}
      <FormControlContext value={group}>{children}</FormControlContext>
      {helperText == null ? null : (
        <Field.Description className={slot.helperText}>
          {helperText}
        </Field.Description>
      )}
    </Field.Root>
  );
}

/** Stacks several `FormControlLabel`s. */
export const FormGroup = createPart("FormGroup", "div", "flex flex-col gap-1");

const labelStyles = createStyles({
  slots: {
    root: "group/choice inline-flex w-fit cursor-pointer items-center gap-2.5 py-1 text-sm has-data-disabled:cursor-default pointer-coarse:min-h-11 pointer-coarse:text-base",
    // The control dims itself, so only the text needs it here.
    label: "min-w-0 group-has-data-disabled/choice:opacity-60",
  },
  variants: {
    labelPlacement: {
      end: {},
      start: { root: "flex-row-reverse" },
      top: { root: "flex-col-reverse gap-1.5" },
      bottom: { root: "flex-col gap-1.5" },
    },
  },
});

/** The props of `FormControlLabel`. */
export interface FormControlLabelProps
  extends Styled<Omit<ComponentProps<"label">, "children">, "root" | "label"> {
  /**
   * The `Checkbox`, `Radio` or `Switch`. Its own `name` has to be on this element, so put a
   * `Tooltip` around the `FormControlLabel` and not around the control.
   */
  control: ReactElement<{ name?: string }>;
  label: ReactNode;
  labelPlacement?: "end" | "start" | "top" | "bottom";
}

/** Gives a `Checkbox`, `Radio` or `Switch` its text. A click on the text works too. */
export function FormControlLabel(inProps: FormControlLabelProps) {
  const {
    control,
    label,
    labelPlacement = "end",
    className,
    classes,
    ...props
  } = useThemeProps("FormControlLabel", inProps);
  const slot = useSlotClasses(
    "FormControlLabel",
    labelStyles,
    { className, classes },
    { labelPlacement },
  );
  const group = useContext(FormControlContext);
  const content = (
    <>
      {control}
      <span className={slot.label}>{label}</span>
    </>
  );
  if (group != null && !group.hasName && control.props.name != null) {
    // A field of Base UI without a name takes the name of its last control and gives it to all of
    // them. A field per choice keeps the name of each choice.
    return (
      <Field.Root
        {...group.checks}
        render={<label {...props} />}
        className={slot.root}
      >
        {content}
      </Field.Root>
    );
  }
  if (group != null) {
    // A field knows one control. Each `Field.Item` holds the ids of its own control, so that
    // every choice keeps its own name.
    return (
      <Field.Item render={<label {...props} />} className={slot.root}>
        {content}
      </Field.Item>
    );
  }
  return (
    <label {...props} className={slot.root}>
      {content}
    </label>
  );
}
