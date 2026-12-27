import { type ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "w-fit text-sm font-(weight:--label-weight)" },
});

/** The props of `Label`. */
export interface LabelProps extends Styled<ComponentProps<"label">, "root"> {
  /** Adds a star after the text. A screen reader takes this fact from the control. */
  required?: boolean;
  /** Another element or component to render. */
  render?: useRender.RenderProp;
}

/** The name of a control of the app. The fields of this package bring their own label. */
export default function Label(inProps: LabelProps) {
  const {
    required = false,
    render,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Label", inProps);
  const slot = useSlotClasses(
    "Label",
    styles,
    { className, classes },
    { required },
  );
  const content = (
    <>
      {children}
      {required ? <span aria-hidden="true"> *</span> : null}
    </>
  );
  return useRender({
    defaultTagName: "label",
    render,
    props: { ...props, className: slot.root, children: content },
  });
}
