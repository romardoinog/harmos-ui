import joinClasses from "../utils/joinClasses";
import toShortSize from "../utils/toShortSize";
import { type SlotClasses } from "./types";

/** The props that pick the classes of a component, for example `{ variant: "outlined", size: "small" }`. */
export type StyleState = Readonly<
  Record<string, string | number | boolean | null | undefined>
>;

interface StyleOptions<Slot extends string> {
  /** The classes that each inner part always has. */
  slots: Readonly<Record<Slot, string>>;
  /** Classes per value of a prop. A boolean prop uses the keys `true` and `false`. */
  variants?: Readonly<
    Record<string, Readonly<Record<string, SlotClasses<Slot>>>>
  >;
  /** Classes for a combination of props. */
  compoundVariants?: ReadonlyArray<{
    when: StyleState;
    classes: SlotClasses<Slot>;
  }>;
}

/** Turns the state of a component into the classes of each inner part. */
export type Styles<Slot extends string> = (
  state: StyleState,
) => Record<Slot, string>;

const normalizeSize = (value: StyleState[string]) => {
  const isLong = value === "small" || value === "medium" || value === "large";
  return isLong ? toShortSize(value) : value;
};

/**
 * Says whether each of the given props is equal in the state. For the prop `size`, the long and
 * the short name of a size are equal: `small` and `sm`, `medium` and `md`, `large` and `lg`.
 */
export function isMatch(props: object, state: StyleState) {
  for (const [key, value] of Object.entries(props)) {
    if (state[key] === value) continue;
    if (key !== "size") return false;
    // An app can write `size: "small"` in a theme variant while the state of the component holds `sm`.
    if (normalizeSize(state.size) !== normalizeSize(value)) return false;
  }
  return true;
}

/**
 * Describes the look of a component with Tailwind classes, for each of its slots and variants.
 * A value that is not in `variants` adds no classes, so an app can bring its own values.
 */
export default function createStyles<Slot extends string>({
  slots,
  variants = {},
  compoundVariants = [],
}: StyleOptions<Slot>): Styles<Slot> {
  return (state) => {
    const layers: Array<SlotClasses<Slot>> = [slots];
    for (const prop in variants) {
      const layer = variants[prop]?.[String(state[prop])];
      if (layer != null) layers.push(layer);
    }
    for (const { when, classes } of compoundVariants) {
      if (isMatch(when, state)) layers.push(classes);
    }
    const merged: Record<Slot, string> = { ...slots };
    for (const slot in merged) {
      merged[slot] = joinClasses(layers.map((layer) => layer[slot]));
    }
    return merged;
  };
}
