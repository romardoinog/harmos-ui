import { useContext } from "react";

import joinClasses from "../utils/joinClasses";
import { isMatch, type StyleState, type Styles } from "./createStyles";
import { type AnyComponentTheme, type ComponentName } from "./createTheme";
import ThemeContext from "./ThemeContext";
import { type SlotClasses } from "./types";

/**
 * Returns the final classes of each inner part. From weak to strong: the component, the theme
 * `classes`, the theme `variants`, the `classes` prop, and `className` on the root. A stronger
 * class removes a weaker one that sets the same thing. A `color` in the state adds its tone
 * class to the root: `"error"` → `tone-error`.
 */
export default function useSlotClasses<Slot extends string>(
  component: ComponentName,
  styles: Styles<Slot>,
  overrides: { className?: string; classes?: SlotClasses<Slot> },
  state: StyleState,
): Readonly<Record<Slot, string>> {
  const { components } = useContext(ThemeContext);
  const theme: AnyComponentTheme = components[component] ?? {};
  const variants = (theme.variants ?? []).filter((variant) =>
    isMatch(variant.props, state),
  );
  const classes = styles(state);
  for (const slot in classes) {
    const isRoot = slot === "root";
    classes[slot] = joinClasses(
      isRoot && state.color != null ? `tone-${state.color}` : null,
      classes[slot],
      theme.classes?.[slot],
      variants.map((variant) => variant.classes[slot]),
      overrides.classes?.[slot],
      isRoot ? overrides.className : null,
    );
  }
  return classes;
}
