import { type ControlSize } from "../theme/types";

/** The short names of the sizes. The styles of a component with a `ControlSize` use them as keys. */
export type ShortSize = "xs" | "sm" | "md" | "lg";

/** Turns both spellings of a size into the short one: `"small"` → `"sm"`, and `"sm"` stays `"sm"`. */
export default function toShortSize(size: ControlSize): ShortSize {
  if (size === "small") return "sm";
  if (size === "medium") return "md";
  if (size === "large") return "lg";
  return size;
}
