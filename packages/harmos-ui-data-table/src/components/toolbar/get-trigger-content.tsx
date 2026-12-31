import { type ReactNode } from "react";

/**
 * Returns the content of a button that shows only its icon. A screen reader reads the text, and a
 * mouse shows it as a tooltip. The own content of an app shows as it is.
 */
export default function getTriggerContent(
  children: ReactNode,
  label: string,
): { title?: string; children: ReactNode } {
  if (children != null) return { children };
  return { title: label, children: <span className="sr-only">{label}</span> };
}
