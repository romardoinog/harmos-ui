import { isValidElement } from "react";
import { Button as BaseButton } from "@base-ui/react/button";

/** Whether `render` is a link: an `<a href>`, or the link of a router with `to` or `href`. */
function isLink(render: BaseButton.Props["render"]): boolean {
  if (!isValidElement<{ href?: unknown; to?: unknown }>(render)) return false;
  return render.props.href != null || render.props.to != null;
}

/**
 * The button under every component that a person can press. With a link in `render`, a screen
 * reader announces a link and not a button.
 */
export default function ButtonBase({
  render,
  nativeButton = render == null,
  ...props
}: BaseButton.Props) {
  // Base UI gives role="button" to an element that is no <button>. A `role` in the props
  // replaces it, also when its value is undefined, and the link then keeps its own role.
  const linkProps = isLink(render) ? { role: undefined } : null;
  return (
    <BaseButton
      {...linkProps}
      {...props}
      render={render}
      nativeButton={nativeButton}
    />
  );
}
