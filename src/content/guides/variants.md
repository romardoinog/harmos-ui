An app can add its own variants and colours. TypeScript then accepts them like the built-in ones.

## Add a variant

Give the variant its classes in the theme. Then add its name to the type.

```tsx
import { createTheme } from "@romardoinog/harmos-ui";

declare module "@romardoinog/harmos-ui/Button" {
  interface ButtonVariantOverrides {
    dashed: true;
  }
}

const theme = createTheme({
  components: {
    Button: {
      variants: [
        {
          props: { variant: "dashed" },
          classes: {
            root: "border-dashed border-(--tone-text)/60 text-(--tone-text)",
          },
        },
      ],
    },
  },
});
```

Use it like any other variant. It works with every colour, because its classes read the variables of the colour.

```tsx
<Button variant="dashed" color="error">
  Add
</Button>;
```

The path in `declare module` names the file of the component. TypeScript cannot extend a type through the short path `@romardoinog/harmos-ui`.

## Add a colour

The `color` prop adds a class to the component: `color="brand"` adds `tone-brand`. That class sets four variables, and the component reads them. One class works for buttons, chips, fields and every other component.

```css
@layer components {
  .tone-brand {
    --tone: #7c3aed;
    --tone-hover: #6428c8;
    --on-tone: #ffffff;
    --tone-text: #7c3aed;
  }
}
```

| Variable       | Use                                   |
| -------------- | ------------------------------------- |
| `--tone`       | The fill                              |
| `--tone-hover` | The fill under the pointer            |
| `--on-tone`    | Text on the fill                      |
| `--tone-text`  | Text, a border or an icon on the page |

Then add the name to the type:

```ts
declare module "@romardoinog/harmos-ui/types" {
  interface ColorOverrides {
    brand: true;
  }
}
```

```tsx
<Button variant="contained" color="brand">
  Upgrade
</Button>;
```

Make sure that the contrast of the text is sufficient in both modes. Normal text needs 4.5:1.
