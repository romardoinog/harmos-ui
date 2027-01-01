import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type ControlSize, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import { FOCUS_RING, ICON_SIZE } from "../utils/classes";
import toShortSize from "../utils/toShortSize";

const styles = createStyles({
  slots: {
    // `[&>*>svg]` reaches an icon with a `Badge` around it.
    root: `inline-grid shrink-0 place-items-center rounded-2xl text-(--tone-text) transition-colors hover:bg-(--tone-text)/10 data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&>*>svg:not([class*='size-'])]:size-[1em] ${ICON_SIZE} ${FOCUS_RING}`,
  },
  variants: {
    size: {
      xs: { root: "size-6 rounded-lg text-sm" },
      sm: { root: "size-8 rounded-xl text-base" },
      md: { root: "size-10 text-xl" },
      lg: { root: "size-12 text-2xl" },
    },
    edge: {
      start: { root: "-ms-2" },
      end: { root: "-me-2" },
    },
  },
  // The icon of an `xs` button has only 5px around it, so an offset of 8px would move it past the
  // edge.
  compoundVariants: [
    { when: { size: "xs", edge: "start" }, classes: { root: "-ms-1.25" } },
    { when: { size: "xs", edge: "end" }, classes: { root: "-me-1.25" } },
  ],
});

/**
 * The props of `IconButton` without the rule for its name. A component that gives the button a
 * name of its own, such as `SidebarTrigger`, takes these.
 */
export interface IconButtonBaseProps extends Styled<BaseButton.Props, "root"> {
  color?: Color;
  /** `xs`, `sm`, `md` or `lg`. The long names `small`, `medium` and `large` equal the last three. */
  size?: ControlSize;
  /** Pulls the button to an edge, so that its icon lines up with the text of the block. */
  edge?: "start" | "end" | null;
}

/**
 * The two ways to name an `IconButton`. The type requires one of them. A component that passes
 * its props on to an `IconButton` adds this type to its own props.
 */
export type IconButtonName =
  | {
      /** The name of the button for a screen reader. Give this prop or `aria-labelledby`. */
      "aria-label": string;
    }
  | {
      /** The id of the element whose text names the button. Give this prop or `aria-label`. */
      "aria-labelledby": string;
    };

/** The props of `IconButton`. */
export type IconButtonProps = IconButtonName & IconButtonBaseProps;

const NO_NAME =
  "HARMOS UI: an IconButton has no accessible name. Give it an aria-label or an aria-labelledby.";

let hasWarned = false;

/** Says whether a naming prop holds a text. */
const isName = (value: unknown) =>
  typeof value === "string" && value.trim() !== "";

/**
 * Logs one error per page load if a button arrives without a name. The type refuses such a
 * button, but a caller in JavaScript and a spread of loose props still reach this line. The
 * bundler of the app replaces `process.env.NODE_ENV`, so a production build drops the check.
 */
function warnWithoutName(label: unknown, labelledBy: unknown) {
  if (process.env.NODE_ENV === "production" || hasWarned) return;
  if (isName(label) || isName(labelledBy)) return;
  hasWarned = true;
  console.error(NO_NAME);
}

/**
 * A button that shows only an icon. An icon has no text, so the button needs an `aria-label` or an
 * `aria-labelledby`. Inside a `Tooltip`, give the button the text of the tooltip as its
 * `aria-label`: the tooltip then adds no description, and a screen reader reads the name once.
 */
export default function IconButton(inProps: IconButtonProps) {
  const {
    color = "secondary",
    size = "medium",
    edge = null,
    className,
    classes,
    ...props
  } = useThemeProps("IconButton", inProps);
  warnWithoutName(props["aria-label"], props["aria-labelledby"]);
  const slot = useSlotClasses(
    "IconButton",
    styles,
    { className, classes },
    { color, size: toShortSize(size), edge },
  );
  return <ButtonBase {...props} className={slot.root} />;
}
