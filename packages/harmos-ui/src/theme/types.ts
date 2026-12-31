/** Extra Tailwind classes per inner part of a component. */
export type SlotClasses<Slot extends string> = Partial<Record<Slot, string>>;

/**
 * Lets an app add a colour name. Add the class `tone-brand` in CSS, then:
 *
 * @example
 * declare module "@romardoinog/harmos-ui/types" {
 *   interface ColorOverrides { brand: true }
 * }
 */
// biome-ignore lint/suspicious/noEmptyInterface: an app fills it with module augmentation.
export interface ColorOverrides {}

/** The value of a `color` prop. Each one is a `tone-*` class in `styles.css`. */
export type Color =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "inherit"
  | keyof ColorOverrides;

/** The value of a `size` prop. */
export type Size = "small" | "medium" | "large";

/**
 * The value of the `size` prop of `Button`, `ButtonGroup`, `IconButton` and `Chip`. `small`,
 * `medium` and `large` equal `sm`, `md` and `lg`.
 */
export type ControlSize = Size | "xs" | "sm" | "md" | "lg";

/**
 * The props of a component of this package: the props of its element, plus `className` for the
 * root and `classes` for the inner parts.
 */
export type Styled<BaseProps, Slot extends string> = Omit<
  BaseProps,
  "className" | "color"
> & {
  /** Classes for the root. They win over every other class. */
  className?: string;
  /** Classes per inner part. */
  classes?: SlotClasses<Slot>;
};
