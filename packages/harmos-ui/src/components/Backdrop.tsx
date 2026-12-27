import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { Fade } from "./Transitions";

const styles = createStyles({
  slots: {
    root: "fixed inset-0 z-40 grid place-items-center bg-backdrop text-snow",
  },
});

/** The props of `Backdrop`. */
export interface BackdropProps extends Styled<ComponentProps<"div">, "root"> {
  open: boolean;
}

/** Dims the page, for example behind a `CircularProgress`. A `Dialog` brings its own. */
export default function Backdrop(inProps: BackdropProps) {
  const { open, className, classes, ...props } = useThemeProps(
    "Backdrop",
    inProps,
  );
  const slot = useSlotClasses("Backdrop", styles, { className, classes }, {});
  return (
    <Fade in={open}>
      <div {...props} className={slot.root} />
    </Fade>
  );
}
