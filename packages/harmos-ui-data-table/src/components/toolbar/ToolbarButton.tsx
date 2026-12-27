import { isValidElement } from "react";
import Button, { type ButtonProps } from "@romardoinog/harmos-ui/Button";

import { useToolbarItem } from "./toolbar-context";

/** The props of `ToolbarButton`: the props of the Harmos UI `Button`. */
export type ToolbarButtonProps = ButtonProps;

/** Puts the focus outline on the edge of the button, because the buttons stand close together. */
export const EDGE_FOCUS = "[--focus-offset:calc(var(--focus-width)*-1)]";

function ItemButton({
  className = "",
  variant = "text",
  ...props
}: ToolbarButtonProps) {
  const item = useToolbarItem();
  // On a filled button, an outline inside would have the colour of its background.
  const focusClass = variant === "text" ? EDGE_FOCUS : "";
  return (
    <Button
      variant={variant}
      color="secondary"
      size="small"
      // Undo gets disabled by its own click, and the focus must not jump to the page then.
      focusableWhenDisabled
      {...props}
      {...item}
      // A print shows a copy of the toolbar, and a button on paper does nothing.
      className={`px-2 pointer-coarse:px-3 print:hidden [[data-toolbar-group]_&]:pointer-fine:px-1.5 [[data-toolbar-group]_&]:max-lg:pointer-coarse:flex-1 [[data-toolbar-group]_&]:max-lg:pointer-coarse:px-0 ${focusClass} ${className}`}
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
