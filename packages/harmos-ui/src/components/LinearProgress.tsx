import { Progress } from "@base-ui/react/progress";

import createStyles from "../theme/createStyles";
import { type Color, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: {
    root: "w-full",
    track: "h-1.5 w-full overflow-hidden rounded-xs bg-(--tone-text)/18",
    // Without a value, a short bar runs from the start to the end. With reduced motion, it stays
    // still at the start.
    // The text tone keeps the bar readable on its track in both colour schemes.
    bar: "h-full rounded-xs bg-(--tone-text) transition-[width] duration-300 data-indeterminate:w-2/5 motion-safe:data-indeterminate:animate-indeterminate rtl:[--flow:-1] motion-reduce:transition-none",
  },
});

/** The props of `LinearProgress`. */
export interface LinearProgressProps
  extends Styled<
    Omit<Progress.Root.Props, "value" | "children">,
    "root" | "track" | "bar"
  > {
  /** The done part, from 0 to 100. Null means that the length of the work is unknown. */
  value?: number | null;
  color?: Color;
}

/** A bar for work in progress. Give it an `aria-label`. */
export default function LinearProgress(inProps: LinearProgressProps) {
  const {
    value = null,
    color = "primary",
    className,
    classes,
    ...props
  } = useThemeProps("LinearProgress", inProps);
  const slot = useSlotClasses(
    "LinearProgress",
    styles,
    { className, classes },
    { color },
  );
  return (
    <Progress.Root {...props} value={value} className={slot.root}>
      <Progress.Track className={slot.track}>
        <Progress.Indicator className={slot.bar} />
      </Progress.Track>
    </Progress.Root>
  );
}
