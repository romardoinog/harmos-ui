import { type ComponentProps } from "react";

import createStyles from "../theme/createStyles";
import { type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";

const styles = createStyles({
  slots: {
    root: "relative w-full overflow-hidden [&>:is(img,svg,video,iframe)]:absolute [&>:is(img,svg,video,iframe)]:inset-0 [&>:is(img,svg,video,iframe)]:size-full [&>:is(img,video)]:object-cover",
  },
});

/** The props of `AspectRatio`. */
export interface AspectRatioProps
  extends Styled<ComponentProps<"div">, "root"> {
  /** The width divided by the height, for example `16 / 9`. */
  ratio?: number;
}

/** Keeps its content at a ratio at every width. A picture, a video or an `iframe` inside fills it. */
export default function AspectRatio(inProps: AspectRatioProps) {
  const {
    ratio = 16 / 9,
    className,
    classes,
    style,
    ...props
  } = useThemeProps("AspectRatio", inProps);
  const slot = useSlotClasses(
    "AspectRatio",
    styles,
    { className, classes },
    {},
  );
  return (
    <div
      {...props}
      className={slot.root}
      style={{ aspectRatio: ratio, ...style }}
    />
  );
}
