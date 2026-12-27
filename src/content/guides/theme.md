A theme changes every component from one place. You never edit a component file.

## Create a theme

`createTheme` contains the changes for each component. `ThemeProvider` gives them to every component inside it.

```tsx
import { createTheme, ThemeProvider } from "@romardoinog/harmos-ui";

const theme = createTheme({
  components: {
    Button: {
      defaultProps: { variant: "contained", size: "small" },
      classes: { root: "rounded-lg", startIcon: "text-base" },
      variants: [
        {
          props: { variant: "outlined", color: "error" },
          classes: { root: "border-2" },
        },
      ],
    },
    Card: { classes: { root: "rounded-xl shadow-sm" } },
  },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <Pages />
    </ThemeProvider>
  );
}
```

Create the theme outside the component, so that it stays the same object on each render.

## The three keys

| Key            | Effect                                                        |
| -------------- | ------------------------------------------------------------- |
| `defaultProps` | The props that a component uses if the app does not pass them |
| `classes`      | Classes for each part of the component, on every use          |
| `variants`     | Classes for the uses whose props match `props`                |

The API section of each component page shows its parts and a sample theme entry.

## Which change wins

If two places set the same thing, the stronger one overrides the other. From weak to strong:

1. The component
2. The theme `classes`
3. The theme `variants`, where a later entry overrides an earlier entry
4. The `classes` prop
5. The `className` prop

## Build one theme on another

`createTheme` merges several options from left to right.

```tsx
const compact = createTheme(theme, {
  components: { TextField: { defaultProps: { size: "small" } } },
});
```

## Give one page another theme

A `ThemeProvider` inside another one adds its theme to the outer theme.

```tsx
<ThemeProvider theme={theme}>
  <Header />
  <ThemeProvider theme={compact}>
    <Payments />
  </ThemeProvider>
</ThemeProvider>;
```

## Translate the texts

A component receives its texts as props, so the theme can set them for the whole app.

```tsx
createTheme({
  components: {
    DataTable: {
      defaultProps: {
        localeText: { search: "Hanapin", noRows: "Walang laman" },
      },
    },
  },
});
```

The table selects each text separately: first from its own `localeText`, then from the theme, then from the English texts.

The data table has ready texts in Arabic, Filipino, French, German, Japanese and Spanish. The page [Texts and languages](/data-table/texts) shows how to import them.

## The data table

`DataTable` has an entry in the theme, although it is in another package. If a file of the app imports `@romardoinog/harmos-ui-data-table`, TypeScript knows the entry.

```tsx
createTheme({
  components: {
    DataTable: {
      defaultProps: { density: "compact", showToolbar: true },
      classes: { frame: "rounded-xl", headCell: "uppercase" },
    },
  },
});
```

The page [All props, options and methods](/data-table/reference) lists its parts. The buttons, menus and fields inside the table use the entries of their own components, for example `Button`.

## Style only the header of a table

A theme variant of `TableCell` can also match `isHead`, `size` and `stickyHeader`. A cell gets these values from the table around it.

```tsx
createTheme({
  components: {
    TableCell: {
      variants: [{ props: { isHead: true }, classes: { root: "text-ink" } }],
    },
  },
});
```

## Change all components at once

A class such as `rounded-lg` changes the corner of one component. To change the corners of all components, set the radii once in `@theme`. For the radii, the colours and the font, read [Colours and dark mode](/guides/colours). For the borders, the shadows and the room, read [Style settings](/guides/style-settings).
