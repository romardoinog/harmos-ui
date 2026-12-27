import { type ReactNode, useContext, useMemo } from "react";

import createTheme, { type Theme } from "./createTheme";
import ThemeContext from "./ThemeContext";

/**
 * Gives a theme to every component inside it. A provider inside another one merges its theme
 * over the outer theme. Colours are not here: they are the CSS variables of `styles.css`.
 */
export default function ThemeProvider({
  theme,
  children,
}: {
  /** The result of `createTheme`. */
  theme: Theme;
  children: ReactNode;
}) {
  const outer = useContext(ThemeContext);
  const merged = useMemo(() => createTheme(outer, theme), [outer, theme]);
  return <ThemeContext value={merged}>{children}</ThemeContext>;
}
