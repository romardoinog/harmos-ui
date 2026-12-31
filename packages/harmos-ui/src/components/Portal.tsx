import { type ReactNode } from "react";
import { createPortal } from "react-dom";

import NoSsr from "./NoSsr";

/** Renders its children in another element: `document.body`, or the given container. */
export default function Portal({
  children,
  container = null,
}: {
  children: ReactNode;
  container?: Element | null;
}) {
  return (
    <NoSsr>{() => createPortal(children, container ?? document.body)}</NoSsr>
  );
}
