import { useContext } from "react";

import { type ComponentName } from "./createTheme";
import ThemeContext from "./ThemeContext";

/** Fills the props that the app did not pass with the `defaultProps` of the theme. */
export default function useThemeProps<Props extends object>(
  component: ComponentName,
  props: Props,
): Props {
  const { components } = useContext(ThemeContext);
  // The theme types tie each name to the props of its component, so the defaults fit `Props`.
  const defaults = components[component]?.defaultProps as
    | Partial<Props>
    | undefined;
  if (defaults == null) return props;
  const merged = { ...props };
  for (const key in defaults) {
    const value = defaults[key];
    if (merged[key] === undefined && value !== undefined) merged[key] = value;
  }
  return merged;
}
