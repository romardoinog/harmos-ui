import { type ReactNode } from "react";

/**
 * Tells if a part of a component has nothing to show: null, undefined, a boolean or an empty text.
 * `isNew && "New"` can give `false`, and the box around it would stand there empty. A 0 is content.
 */
export default function isBlank(content: ReactNode): boolean {
  return content == null || typeof content === "boolean" || content === "";
}
