const BREAKPOINTS = ["xs", "sm", "md", "lg", "xl"] as const;

type Breakpoint = (typeof BREAKPOINTS)[number];

/** One value for every width, or one per breakpoint: `{ xs: 1, md: 3 }`. */
export type Responsive<Value extends string | number> =
  Value | Partial<Record<Breakpoint, Value>>;

/**
 * Turns a responsive value into CSS variables, one per breakpoint. Tailwind cannot write a class
 * for a number that it learns at run time, so the classes read these variables instead. Each
 * breakpoint without a value takes the next smaller one. The breakpoints below the first given
 * one take `start`, or that first value if there is no `start`.
 *
 * @example
 * getResponsiveVars("gap", { xs: 1, md: 3 }, String)
 * // → { "--gap-xs": "1", "--gap-sm": "1", "--gap-md": "3", "--gap-lg": "3", "--gap-xl": "3" }
 */
export default function getResponsiveVars<Value extends string | number>(
  property: string,
  value: Responsive<Value>,
  toCss: (value: Value) => string,
  start: Value | null = null,
): Record<string, string> {
  const steps: Partial<Record<Breakpoint, Value>> =
    typeof value === "object" ? value : { xs: value };
  let current = start;
  for (const breakpoint of BREAKPOINTS) {
    current ??= steps[breakpoint] ?? null;
  }
  const vars: Record<string, string> = {};
  if (current == null) return vars;
  for (const breakpoint of BREAKPOINTS) {
    current = steps[breakpoint] ?? current;
    vars[`--${property}-${breakpoint}`] = toCss(current);
  }
  return vars;
}
