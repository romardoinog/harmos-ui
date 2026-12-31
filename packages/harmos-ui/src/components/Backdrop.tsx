import { type ComponentProps } from "react";
import { Collapsible } from "@base-ui/react/collapsible";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import { BACKDROP } from "../utils/classes";

const styles = createStyles({
  slots: {
    root: `${BACKDROP} z-40 grid place-items-center text-snow`,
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
    // The panel is the backdrop itself, with no box around it. The opacity of a box would keep the
    // `z-index` of the backdrop inside it, and the box would take a place in the layout.
    <Collapsible.Root open={open} render={({ children }) => <>{children}</>}>
      <Collapsible.Panel {...props} className={slot.root} />
    </Collapsible.Root>
  );
}
