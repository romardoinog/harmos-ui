import { type ReactNode, useContext } from "react";
import { type Button as BaseButton } from "@base-ui/react/button";

import createStyles from "../theme/createStyles";
import { type Color, type ControlSize, type Styled } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import ButtonBase from "../utils/ButtonBase";
import ButtonGroupContext from "../utils/ButtonGroupContext";
import {
  CONTROL_ICON,
  CONTROL_SIZES,
  FOCUS_RING,
  ICON_SIZE,
} from "../utils/classes";
import toShortSize from "../utils/toShortSize";
import CircularProgress from "./CircularProgress";

/**
 * The look of a pressed button. `transform` and the variable leave the classes `translate-*` and
 * `shadow-*` of an app alone, which `active:translate-*` and `active:shadow-*` would replace.
 */
const PRESSED =
  "active:[--control-shadow:var(--control-shadow-pressed)] active:[transform:translate(var(--press-offset),var(--press-offset))]";

const styles = createStyles({
  slots: {
    root: `relative inline-flex max-w-full shrink-0 items-center justify-center border border-transparent text-center font-(weight:--label-weight) transition-colors data-disabled:pointer-events-none data-disabled:opacity-50 [&>svg]:shrink-0 ${FOCUS_RING}`,
    startIcon: `inline-flex shrink-0 text-(length:--control-icon) ${ICON_SIZE}`,
    endIcon: `inline-flex shrink-0 text-(length:--control-icon) ${ICON_SIZE}`,
  },
  variants: {
    variant: {
      text: { root: "text-(--tone-text) hover:bg-(--tone-text)/10" },
      outlined: {
        root: `border-(color:--color-control-edge,color-mix(in_oklab,var(--tone-text)_40%,transparent)) text-(--tone-text) hover:border-(color:--color-control-edge,color-mix(in_oklab,var(--tone-text)_70%,transparent)) hover:bg-(--tone-text)/6 shadow-(--control-shadow) ${PRESSED}`,
      },
      contained: {
        root: `border-(color:--color-control-edge,transparent) bg-(--tone) text-(--on-tone) hover:bg-(--tone-hover) shadow-(--control-shadow) ${PRESSED}`,
      },
    },
    // The vertical padding is for a label of two lines. From `sm` up, it leaves room for a `Kbd` of
    // 24px. An `xs` button is itself 24px high, so a `Kbd` makes it taller. `--icon-pad` is as wide
    // as the gap of the size.
    size: {
      xs: {
        root: `min-h-6 gap-1 rounded-lg px-2 text-xs/4 [--control-icon:0.875rem] [--icon-pad:--spacing(1)] pointer-coarse:min-h-11 ${CONTROL_ICON} py-[calc(0.125rem-var(--default-border-width))]`,
      },
      sm: {
        root: `${CONTROL_SIZES.small} [--icon-pad:--spacing(1.5)] py-[calc(0.25rem-var(--default-border-width))]`,
      },
      md: { root: `${CONTROL_SIZES.medium} [--icon-pad:--spacing(2)] py-1.5` },
      lg: {
        root: `${CONTROL_SIZES.large} gap-2.5 [--icon-pad:--spacing(2.5)] py-2.5`,
      },
    },
    // While the button has a label, the side of an icon gets the gap as its padding, so the icon
    // stands as far from the edge as from the label. The side without an icon keeps the wider
    // padding of the size. A button without a label keeps both paddings, so its icon stands in
    // the middle.
    hasStartIcon: { true: { root: "ps-(--icon-pad)" } },
    hasEndIcon: { true: { root: "pe-(--icon-pad)" } },
    fullWidth: { true: { root: "w-full" } },
  },
});

/**
 * Lets an app add a variant name. The theme gives it its classes:
 *
 * @example
 * declare module "@romardoinog/harmos-ui/Button" {
 *   interface ButtonVariantOverrides { dashed: true }
 * }
 */
// biome-ignore lint/suspicious/noEmptyInterface: an app fills it with module augmentation.
export interface ButtonVariantOverrides {}

/** The value of the `variant` prop of a `Button`. */
export type ButtonVariant =
  "text" | "outlined" | "contained" | keyof ButtonVariantOverrides;

/** The props of `Button`. */
export interface ButtonProps
  extends Styled<BaseButton.Props, "root" | "startIcon" | "endIcon"> {
  variant?: ButtonVariant;
  color?: Color;
  /** `xs`, `sm`, `md` or `lg`. The long names `small`, `medium` and `large` equal the last three. */
  size?: ControlSize;
  fullWidth?: boolean;
  /**
   * An icon before the label. While the button has a label, the side of the icon gets a smaller
   * padding. If a class hides the label, set `px-*` in `className`, so the icon stands in the
   * middle.
   */
  startIcon?: ReactNode;
  /** An icon after the label. It follows the padding rule of `startIcon`. */
  endIcon?: ReactNode;
  /** Shows a spinner over the text and blocks the button. */
  loading?: boolean;
  /** Makes the button a link. For the link of a router, pass `render={<Link to="…" />}`. */
  href?: string | null;
}

function LoadingContent({ children }: { children: ReactNode }) {
  return (
    <>
      {/* The invisible text keeps the width of the button and its name for a screen reader. The
          icon class of the button does not reach an `svg` in this extra box. */}
      <span
        className={`inline-flex items-center gap-[inherit] opacity-0 [&>svg]:shrink-0 ${CONTROL_ICON}`}
      >
        {children}
      </span>
      <CircularProgress
        aria-hidden="true"
        color="inherit"
        size="var(--control-icon)"
        className="absolute inset-0 m-auto"
      />
    </>
  );
}

/**
 * Fills `variant`, `color` and `size` from the `ButtonGroup` around the button. The group fills
 * the props before the theme does, so a default of the theme can't split a group.
 */
function useGroupedProps(props: ButtonProps): ButtonProps {
  const group = useContext(ButtonGroupContext);
  return {
    ...props,
    variant: props.variant ?? group?.variant,
    color: props.color ?? group?.color,
    size: props.size ?? group?.size,
  };
}

/** A button for an action. Use `contained` for the main action of a block. */
export default function Button(inProps: ButtonProps) {
  const {
    variant = "text",
    color = "primary",
    size = "medium",
    fullWidth = false,
    startIcon = null,
    endIcon = null,
    loading = false,
    disabled = false,
    href = null,
    render = href == null ? undefined : <a href={href} />,
    children,
    className,
    classes,
    ...props
  } = useThemeProps("Button", useGroupedProps(inProps));
  // React draws nothing for these values, so the button has no label.
  const hasLabel =
    children != null && typeof children !== "boolean" && children !== "";
  const slot = useSlotClasses(
    "Button",
    styles,
    { className, classes },
    {
      variant,
      color,
      size: toShortSize(size),
      hasStartIcon: hasLabel && startIcon != null,
      hasEndIcon: hasLabel && endIcon != null,
      fullWidth,
      loading,
      disabled,
    },
  );
  const content = (
    <>
      {startIcon == null ? null : (
        <span className={slot.startIcon}>{startIcon}</span>
      )}
      {children}
      {endIcon == null ? null : <span className={slot.endIcon}>{endIcon}</span>}
    </>
  );
  return (
    <ButtonBase
      // A native disabled button loses the focus, and the person would start again at the top.
      focusableWhenDisabled={loading}
      {...props}
      render={render}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={slot.root}
    >
      {loading ? <LoadingContent>{content}</LoadingContent> : content}
    </ButtonBase>
  );
}
