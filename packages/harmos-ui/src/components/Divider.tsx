import { Separator } from "@base-ui/react/separator";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: { root: "shrink-0 border-line" },
  variants: {
    orientation: {
      horizontal: { root: "w-full border-t" },
      vertical: { root: "h-auto self-stretch border-s" },
    },
    variant: { fullWidth: {}, inset: {}, middle: {} },
    // A line with a text in it: a line before the text and one after it.
    hasText: {
      true: {
        root: "flex items-center gap-3 border-0 text-sm text-muted before:flex-1 before:border-t before:border-line after:flex-1 after:border-t after:border-line",
      },
    },
  },
  compoundVariants: [
    {
      when: { orientation: "horizontal", variant: "inset" },
      classes: { root: "ms-16 w-auto" },
    },
    {
      when: { orientation: "horizontal", variant: "middle" },
      classes: { root: "mx-4 w-auto" },
    },
    {
      when: { orientation: "vertical", variant: "middle" },
      classes: { root: "my-2" },
    },
  ],
});

/** The props of `Divider`. */
export interface DividerProps extends Styled<Separator.Props, "root"> {
  /** `inset` starts at the text of a list with avatars. `middle` leaves room on both sides. */
  variant?: "fullWidth" | "inset" | "middle";
}

/** A thin line between two parts. Its children show as a text in the line. */
export default function Divider(inProps: DividerProps) {
  const {
    variant = "fullWidth",
    orientation = "horizontal",
    className,
    classes,
    ...props
  } = useThemeProps("Divider", inProps);
  const slot = useSlotClasses(
    "Divider",
    styles,
    { className, classes },
    { variant, orientation, hasText: props.children != null },
  );
  return (
    <Separator {...props} orientation={orientation} className={slot.root} />
  );
}
