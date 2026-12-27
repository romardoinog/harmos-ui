type Side = "top" | "right" | "bottom" | "left";

/** Where a floating part stands: a side of the anchor, and the end that it lines up with. */
export type Placement = Side | `${Side}-start` | `${Side}-end`;

const PLACEMENTS = {
  top: { side: "top", align: "center" },
  "top-start": { side: "top", align: "start" },
  "top-end": { side: "top", align: "end" },
  right: { side: "right", align: "center" },
  "right-start": { side: "right", align: "start" },
  "right-end": { side: "right", align: "end" },
  bottom: { side: "bottom", align: "center" },
  "bottom-start": { side: "bottom", align: "start" },
  "bottom-end": { side: "bottom", align: "end" },
  left: { side: "left", align: "center" },
  "left-start": { side: "left", align: "start" },
  "left-end": { side: "left", align: "end" },
} as const satisfies Record<
  Placement,
  { side: Side; align: "start" | "center" | "end" }
>;

/** Splits a placement of Material UI into the two props of Base UI. `"top-start"` → side `top`, align `start`. */
export default function getPlacement(placement: Placement) {
  return PLACEMENTS[placement];
}
