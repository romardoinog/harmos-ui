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
        root: "flex items-center gap-3 border-0 text-sm text-muted before:flex-1 before:border-line after:flex-1 after:border-line",
      },
    },
  },
  compoundVariants: [
    {
      when: { orientation: "horizontal", hasText: true },
      classes: { root: "before:border-t after:border-t" },
    },
    {
      when: { orientation: "vertical", hasText: true },
      classes: { root: "flex-col before:border-s after:border-s" },
    },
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
  const hasText = props.children != null;
  const slot = useSlotClasses(
    "Divider",
    styles,
    { className, classes },
    { variant, orientation, hasText },
  );
  // A screen reader does not read the children of a separator, so a line with a text is a plain
  // box. A `role` in the props replaces the one of Base UI, also when its value is undefined.
  const textProps = { role: undefined, "aria-orientation": undefined };
  return (
    <Separator
      {...(hasText ? textProps : null)}
      {...props}
      orientation={orientation}
      className={slot.root}
    />
  );
}
