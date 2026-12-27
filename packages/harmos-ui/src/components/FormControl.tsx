import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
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

/** Tells a `FormControlLabel` that it is inside a `FormControl`. */
const FormControlContext = createContext(false);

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

/** Gives a group of controls one label, one help text and one error state. */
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
  return (
    <Field.Root
      {...props}
      invalid={error}
      render={<Fieldset.Root />}
      className={slot.root}
    >
      {label == null ? null : (
        <Fieldset.Legend className={slot.label}>{label}</Fieldset.Legend>
      )}
      <FormControlContext value={true}>{children}</FormControlContext>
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
  /** The `Checkbox`, `Radio` or `Switch`. */
  control: ReactElement;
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
  const isInFormControl = useContext(FormControlContext);
  const content = (
    <>
      {control}
      <span className={slot.label}>{label}</span>
    </>
  );
  if (isInFormControl) {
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
