import joinClasses from "../utils/joinClasses";
import { type ThemeComponents } from "./components";

/** The name of a component in the theme. */
export type ComponentName = keyof ThemeComponents;

type ClassesOf<Props> = Props extends { classes?: infer Classes }
  ? NonNullable<Classes>
  : never;

/** What a component takes from its parent. It is no prop, but a theme variant can match it. */
interface ParentStates {
  TableCell: {
    /** Whether the cell is in a `TableHead`. */
    isHead: boolean;
    size: "small" | "medium";
    stickyHeader: boolean;
  };
}

type ParentStateOf<Name> = Name extends keyof ParentStates
  ? ParentStates[Name]
  : unknown;

/** What a theme changes on one component. `ParentState` is what its variants match besides props. */
export interface ComponentTheme<Props, ParentState = unknown> {
  /** Props that the component takes if the app does not pass them. */
  defaultProps?: Partial<Props>;
  /** Classes per inner part, for every use of the component. */
  classes?: ClassesOf<Props>;
  /**
   * Classes for some props only. An entry applies if each of its `props` is equal. It can read the
   * props that set the look, such as `variant`, `color` and `size`.
   */
  variants?: ReadonlyArray<{
    props: Partial<Props & ParentState>;
    classes: ClassesOf<Props>;
  }>;
}

type ComponentThemes = {
  [Name in ComponentName]?: ComponentTheme<
    ThemeComponents[Name],
    ParentStateOf<Name>
  >;
};

/** What an app passes to `createTheme`. */
export interface ThemeOptions {
  components?: ComponentThemes;
}

/** The finished theme for a `ThemeProvider`. */
export interface Theme {
  components: ComponentThemes;
}

/** A `ComponentTheme` without the props of its component, for code that works on every component. */
export interface AnyComponentTheme {
  defaultProps?: object;
  classes?: Readonly<Record<string, string>>;
  variants?: ReadonlyArray<{
    props: object;
    classes: Readonly<Record<string, string>>;
  }>;
}

function mergeClasses(
  weak: AnyComponentTheme["classes"] = {},
  strong: AnyComponentTheme["classes"] = {},
) {
  const merged = { ...weak };
  for (const slot in strong) {
    merged[slot] = joinClasses(merged[slot], strong[slot]);
  }
  return merged;
}

function mergeComponent(
  weak: AnyComponentTheme,
  strong: AnyComponentTheme,
): AnyComponentTheme {
  return {
    defaultProps: { ...weak.defaultProps, ...strong.defaultProps },
    classes: mergeClasses(weak.classes, strong.classes),
    variants: [...(weak.variants ?? []), ...(strong.variants ?? [])],
  };
}

/**
 * Makes a theme that changes the defaults, the classes and the variants of components.
 * Several options merge from left to right, and the later one wins.
 *
 * @example
 * createTheme({ components: { Button: { defaultProps: { variant: "contained" } } } })
 */
export default function createTheme(
  ...options: ReadonlyArray<ThemeOptions>
): Theme {
  const merged: Partial<Record<string, AnyComponentTheme>> = {};
  for (const { components = {} } of options) {
    const themes: Partial<Record<string, AnyComponentTheme>> = components;
    for (const component in themes) {
      merged[component] = mergeComponent(
        merged[component] ?? {},
        themes[component] ?? {},
      );
    }
  }
  // Each entry holds only parts of the options for the same name, so its props still fit.
  return { components: merged as ComponentThemes };
}
