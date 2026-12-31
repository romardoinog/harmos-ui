import { isValidElement } from "react";
import Button, { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useToolbarItem } from "./toolbar-context";

/** The props of `ToolbarButton`: the props of the HARMOS UI `Button`. */
export type ToolbarButtonProps = ButtonProps;

/** Puts the focus outline on the edge of the button, because the buttons stand close together. */
export const EDGE_FOCUS = "[--focus-offset:calc(var(--focus-width)*-1)]";

/**
 * The colour of a button without a fill: muted while it is idle, and ink under the pointer, with the
 * focus and while its panel or menu is open. The states set a variable, so one text colour in the
 * `className` of an app replaces all of them.
 */
export const TOOLBAR_TONE =
  "text-(--toolbar-tone) [--toolbar-tone:var(--color-muted)] hover:[--toolbar-tone:var(--color-ink)] focus-visible:[--toolbar-tone:var(--color-ink)] aria-expanded:[--toolbar-tone:var(--color-ink)]";

/** Replaces the muted colour of `TOOLBAR_TONE` in a button whose filter, search or sort is active. */
export const ACTIVE_TONE = "[--toolbar-tone:var(--color-ink)]";

/** Makes a button of the toolbar at least 40px high and wide for a finger. */
export const TOUCH = "pointer-coarse:min-h-10 pointer-coarse:min-w-10";

/** 32px with an icon of 18px, and 40px for a finger. */
const SMALL_SIZE = `min-w-8 [--control-icon:1.125rem] ${TOUCH}`;

function ItemButton({
  className = "",
  variant = "text",
  color = "secondary",
  size = "small",
  ...props
}: ToolbarButtonProps) {
  const item = useToolbarItem();
  const isText = variant === "text";
  // On a filled button, an outline inside would have the colour of its background.
  const focusClass = isText ? EDGE_FOCUS : "";
  // A colour or a size that the app picks stays as it is.
  const toneClass = isText && color === "secondary" ? TOOLBAR_TONE : "";
  const sizeClass = size === "small" ? SMALL_SIZE : "";
  return (
    <Button
      variant={variant}
      color={color}
      size={size}
      // Undo gets disabled by its own click, and the focus must not jump to the page then.
      focusableWhenDisabled
      {...props}
      {...item}
      // The buttons of the default toolbar show only an icon, so without a padding they are square.
      // A print shows a copy of the toolbar, and a button on paper does nothing.
      className={`px-2 pointer-coarse:px-3 print:hidden [[data-toolbar-group]_&]:px-0 ${sizeClass} ${toneClass} ${focusClass} ${className}`}
    />
  );
}

/**
 * A button of a `Toolbar`, in the look of the other ones. A trigger with
 * `render={<ToolbarButton />}` gives its action to that button, so two buttons never nest.
 */
export default function ToolbarButton({
  render,
  ...props
}: ToolbarButtonProps) {
  const isMerged =
    isValidElement<ToolbarButtonProps>(render) && render.type === ToolbarButton;
  if (!isMerged) return <ItemButton render={render} {...props} />;
  const { onClick, ...own } = render.props;
  return (
    <ToolbarButton
      {...props}
      {...own}
      onClick={(event) => {
        onClick?.(event);
        props.onClick?.(event);
      }}
    />
  );
}
