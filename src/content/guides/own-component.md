Write your own component if Harmos UI lacks a part, or if a part must look entirely different. For a smaller change, read [Pick the smallest change](/guides/theme#pick-the-smallest-change) first.

A component of your app can use the same system. Its class names are in one file, so your screens stay short. The theme can then change it by its name, like a `Button`.

## Write the component

`createStyles` describes the look. `useThemeProps` adds the defaults of the theme. `useSlotClasses` joins all classes in the correct order.

```tsx
import {
  createStyles,
  type Styled,
  useSlotClasses,
  useThemeProps,
} from "@romardoinog/harmos-ui";

const styles = createStyles({
  slots: { root: "rounded-xl p-3", price: "text-lg font-semibold" },
  variants: { size: { small: { root: "p-2" }, medium: {} } },
});

interface PriceTagProps extends Styled<object, "root" | "price"> {
  price: string;
  size?: "small" | "medium";
}

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    PriceTag: PriceTagProps;
  }
}

export default function PriceTag(inProps: PriceTagProps) {
  const {
    price,
    size = "medium",
    className,
    classes,
  } = useThemeProps("PriceTag", inProps);
  const slot = useSlotClasses(
    "PriceTag",
    styles,
    { className, classes },
    { size },
  );
  return (
    <div className={slot.root}>
      <span className={slot.price}>{price}</span>
    </div>
  );
}
```

## Change it from the theme

```tsx
createTheme({
  components: {
    PriceTag: {
      defaultProps: { size: "small" },
      classes: { price: "text-accent" },
    },
  },
});
```

## A component with one element

If the component is one element without its own props, `createPart` is enough.

```tsx
import { createPart, type PartProps } from "@romardoinog/harmos-ui";

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    PriceRow: PartProps<"div">;
  }
}

export const PriceRow = createPart("PriceRow", "div", "flex gap-2");
```
