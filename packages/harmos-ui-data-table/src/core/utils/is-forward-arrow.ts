import { type Table } from "../table";

/**
 * Whether the left or the right arrow points to the next column. In a right-to-left page, the next
 * column stands on the left.
 */
export default function isForwardArrow(
  { elements: { root } }: Table,
  key: string,
): boolean {
  const isRtl = root != null && getComputedStyle(root).direction === "rtl";
  return (key === "ArrowRight") !== isRtl;
}
