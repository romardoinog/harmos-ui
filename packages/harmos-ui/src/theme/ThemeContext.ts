import { createContext } from "react";

import createTheme, { type Theme } from "./createTheme";

/** The theme of the nearest `ThemeProvider`. Without one, it is the empty theme. */
const ThemeContext = createContext<Theme>(createTheme());

export default ThemeContext;
