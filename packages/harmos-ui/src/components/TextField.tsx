import { type ComponentProps, type ReactElement, type ReactNode } from "react";
import { Field } from "@base-ui/react/field";

import createStyles from "../theme/createStyles";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { FIELD_STYLES, FieldFrame, type FieldProps } from "../utils/field";
import TextareaAutosize from "./TextareaAutosize";

const styles = createStyles(FIELD_STYLES);

type OwnProps = FieldProps & {
  /** Shown before the text, for example an icon or a currency sign. */
  startAdornment?: ReactNode;
  /** Shown after the text, for example a unit or an `IconButton`. */
  endAdornment?: ReactNode;
};

/** The props of `TextField`. `multiline` picks between an `input` and a `textarea`. */
export type TextFieldProps = OwnProps &
  (
    | ({ multiline?: false; minRows?: never; maxRows?: never } & Omit<
        ComponentProps<"input">,
        keyof OwnProps
      >)
    | ({
        multiline: true;
        /** The height of the empty field, in lines. */
        minRows?: number;
        /** The height at which the field starts to scroll, in lines. */
        maxRows?: number;
      } & Omit<ComponentProps<"textarea">, keyof OwnProps | "rows">)
  );

/** A text input with its label, help text and error state. */
export default function TextField(inProps: TextFieldProps) {
  const {
    label,
    helperText,
    error = false,
    disabled = false,
    required = false,
    variant = "outlined",
    color = "primary",
    size = "medium",
    fullWidth = true,
    startAdornment = null,
    endAdornment = null,
    id,
    "aria-describedby": describedBy,
    className,
    classes,
    ...input
  } = useThemeProps("TextField", inProps);
  const slot = useSlotClasses(
    "TextField",
    styles,
    { className, classes },
    { variant, color, size, fullWidth, error, disabled },
  );

  let element: ReactElement;
  if (input.multiline === true) {
    const { multiline: _, ...area } = input;
    // With `content-box`, the padding adds to the height of the rows by itself. The height is then
    // right in the HTML of the server, before the area can measure its padding.
    element = <TextareaAutosize {...area} className="box-content" />;
  } else {
    const { multiline: _, minRows: _min, maxRows: _max, ...line } = input;
    element = <input {...line} />;
  }
  return (
    <FieldFrame
      field={{ label, helperText, error, disabled, required }}
      slot={slot}
      name={input.name}
    >
      <div className={slot.box}>
        {startAdornment}
        <Field.Control
          // `Field.Control` links the id to the label and adds the help text to the description.
          id={id}
          aria-describedby={describedBy}
          required={required}
          className={slot.input}
          render={element}
        />
        {endAdornment}
      </div>
    </FieldFrame>
  );
}
