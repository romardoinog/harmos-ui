# Customizing HARMOS UI

An app changes the look of HARMOS UI from the outside. It never edits a component file.

| Goal | Where | Section |
|---|---|---|
| Change a colour, a font or a corner everywhere | CSS variables | [1](#1-colours-fonts-and-corners) |
| Change a default prop everywhere | `defaultProps` in the theme | [2](#2-the-theme) |
| Change the look of one component everywhere | `classes` in the theme | [2](#2-the-theme) |
| Change the look for some props only | `variants` in the theme | [2](#2-the-theme) |
| Add a variant, for example `dashed` | `variants` and a type | [3](#3-a-new-variant) |
| Add a colour, for example `brand` | a CSS class and a type | [4](#4-a-new-colour) |
| Change one single use | `className` or `classes` | [5](#5-one-single-use) |
| Give one page another theme | a second `ThemeProvider` | [6](#6-another-theme-for-one-part) |
| Give a part an entirely different look, or add a new part | your own component with `createStyles` | [7](#7-your-own-component) |

If two places set the same thing, the stronger one wins. From weak to strong:

1. The component
2. The theme `classes`
3. The theme `variants`, where a later entry wins
4. The `classes` prop
5. The `className` prop

A stronger class removes a weaker one that sets the same thing. You don't need `!important`.

## 1. Colours, fonts and corners

Set the variables in the CSS file of the app, after the imports. Every component follows.

```css
@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui/baseline.css";

@theme {
  --color-cobalt: #0f766e;
  --color-cobalt-deep: #0b5a54;
  --font-sans: "Inter", sans-serif;
}
```

| Variable | Use |
|---|---|
| `--color-cobalt`, `--color-cobalt-deep` | The fill of `primary`, and the same fill under the pointer |
| `--color-cobalt-bright` | `primary` as text in dark mode |
| `--color-surface`, `--color-card` | The page, and the blocks on it |
| `--color-ink`, `--color-muted` | Text, and quiet text |
| `--color-line`, `--color-field` | Thin lines, and the border of a field |
| `--color-pass`, `--color-review`, `--color-stop` | `success`, `warning` and `error` |
| `--color-on-cobalt` | Text on the `primary` fill. Set a dark colour for a light fill |
| `--font-sans` | The font. The app must load it: the package does not include the default, Mona Sans |

The fill of `primary` is the same in both modes. A dark brand colour is hard to see on a dark card, so give dark mode a lighter `--color-cobalt` and `--color-cobalt-deep`. `info` follows `--color-accent`, the colour of `primary` as text.

Dark mode has its own values. Set them below the theme:

```css
@layer base {
  :root {
    @variant mode-dark {
      --color-card: #1c1f2b;
    }
  }
}
```

`data-theme="dark"` or `data-theme="light"` on `<html>` picks the mode. Without it, the page follows the system. `mode-dark` covers both, so you write each value once.

### Corners

Set a corner in `@theme` too. Each value keeps its factor `var(--corner-scale, 1)`:

```css
@theme {
  --radius-xs: calc(0.0625rem * var(--corner-scale, 1));
  --radius-sm: calc(0.125rem * var(--corner-scale, 1));
  --radius-md: calc(0.1875rem * var(--corner-scale, 1));
  --radius-lg: calc(0.25rem * var(--corner-scale, 1));
  --radius-xl: calc(0.3125rem * var(--corner-scale, 1));
  --radius-2xl: calc(0.375rem * var(--corner-scale, 1));
  --radius-3xl: calc(0.5rem * var(--corner-scale, 1));
}
```

To change the corners of the whole app, set every step. With only some of them, small and large controls do not match.

| Step | Default | Use |
|---|---|---|
| `--radius-xs` | `0.125rem` | Thin bars: `LinearProgress`, the track of a `Slider`, the thumb of a `ScrollArea` |
| `--radius-sm` | `0.25rem` | `Link`, the text `Skeleton` |
| `--radius-md` | `0.375rem` | Small and medium `Checkbox`, small `Switch`, `xs` `Chip`, `Kbd` |
| `--radius-lg` | `0.5rem` | Large `Checkbox`, `Switch`, `xs` `Button` and `IconButton`, `sm` `Chip`, `Badge`, `Tooltip`, the days of a `Calendar`, the small buttons inside a field |
| `--radius-xl` | `0.75rem` | Fields, toggles and page numbers with the size `small`, `sm` `Button` and `IconButton`, `md` `Chip`, the buttons of a `Menubar` and a `NavigationMenu` |
| `--radius-2xl` | `1rem` | Medium and large fields, toggles and page numbers, `md` and `lg` `Button` and `IconButton`, `lg` `Chip`, menus, popovers, `Command`, `Alert`, `Snackbar`, `Attachment`, `Item` |
| `--radius-3xl` | `1.5rem` | `Card`, `Paper`, `Accordion`, `Dialog`, `Drawer`, `TableContainer`, a floating `Sidebar` |

`baseline.css` draws each corner as a squircle if the browser supports it. A squircle looks sharper than a round corner of the same radius, so `baseline.css` sets `--corner-scale` to 1.75 there. Other browsers use the factor 1 and draw a round corner. Keep the factor in each value, because the corner of an inner part subtracts a scaled value from it.

For straight corners everywhere, set the factor to 0. Write it outside `@layer`, so that it wins over `baseline.css`:

```css
:root {
  --corner-scale: 0;
}
```

A part that sits close to the edge of another part takes its corner from that part. For example, the rows of a menu follow `--radius-2xl`, and the items of a sidebar follow `--radius-3xl`. The frame of a `Menubar`, a `ToggleButtonGroup` and a `CodeBlock` with a header follows the corner of the buttons inside. These corners also follow `--default-border-width`.

The height of a button, a field or a page number is a minimum. To make one lower, set `min-h-*` and not `h-*`.

### Borders, shadows, space and focus

One variable changes each of these for many components at once: the border width, the edge of blocks and of controls, the shadows, the pressed look, the padding of cards, windows and cells, the weight of titles and labels, the heading font, the blur and the focus ring. `node_modules/@romardoinog/harmos-ui/AGENTS.md` lists all of them with their defaults and names the components that each one reaches.

```css
@theme {
  --default-border-width: 2px;
  --color-edge: var(--color-ink);
  --color-control-edge: var(--color-ink);
  --card-shadow: 6px 6px 0 var(--color-ink);
  --control-shadow: 3px 3px 0 var(--color-ink);
  --font-heading: Georgia, serif;
}
```

Change these first. Write classes in the theme only for what they do not reach.

A text size in the theme, for example `text-3xl`, also replaces the line height of the component. Add one with it: `text-3xl/snug`.

## 2. The theme

`createTheme` holds the changes per component. `ThemeProvider` gives them to every component inside it.

```tsx
import { createTheme, ThemeProvider } from "@romardoinog/harmos-ui";

const theme = createTheme({
  components: {
    Button: {
      // Props that a button takes if the app does not pass them.
      defaultProps: { variant: "contained", size: "small" },
      // Classes for every button.
      classes: { root: "rounded-lg", startIcon: "text-base" },
      // Classes for red outlined buttons only.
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

<ThemeProvider theme={theme}>
  <App />
</ThemeProvider>;
```

`Button`, `ButtonGroup`, `Chip` and `IconButton` take the sizes `xs`, `sm`, `md` and `lg`. For these four, `small`, `medium` and `large` still work and equal `sm`, `md` and `lg`.

Create the theme outside the component, so it stays the same object on each render.

`createTheme` merges several options from left to right. Use it to build one theme on another:

```tsx
import { createTheme } from "@romardoinog/harmos-ui";

const theme = createTheme({
  components: { Button: { defaultProps: { variant: "contained" } } },
});

export const compact = createTheme(theme, {
  components: { TextField: { defaultProps: { size: "small" } } },
});
```

## 3. A new variant

Give the variant its classes in the theme. Then add its name to the type.

```tsx
import { Button, createTheme, ThemeProvider } from "@romardoinog/harmos-ui";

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

<ThemeProvider theme={theme}>
  <Button variant="dashed" color="error">
    Add
  </Button>
</ThemeProvider>;
```

The path in `declare module` names the file of the component. TypeScript cannot extend a type through the short path `@romardoinog/harmos-ui`.

## 4. A new colour

The `color` prop puts a class on the component: `color="brand"` adds `tone-brand`. That class sets four variables, and the component reads them. One class then works for buttons, chips, fields and every other component.

```css
@layer components {
  .tone-brand {
    --tone: #7c3aed; /* The fill. */
    --tone-hover: #6428c8; /* The fill under the pointer. */
    --on-tone: #ffffff; /* Text on the fill. */
    --tone-text: #7c3aed; /* Text, a border or an icon on the page. */
  }
}
```

```ts
declare module "@romardoinog/harmos-ui/types" {
  interface ColorOverrides {
    brand: true;
  }
}
```

## 5. One single use

`className` changes the root. `classes` changes the inner parts.

```tsx
<Button className="w-full">Save</Button>
<TextField label="Name" classes={{ box: "bg-panel", input: "font-mono" }} />
```

`render` changes the element, for example from a button to a link.

```tsx
<Button render={<RouterLink to="/tenants" />}>Tenants</Button>
```

## 6. Another theme for one part

A `ThemeProvider` inside another one adds its theme to the outer theme.

```tsx
<ThemeProvider theme={theme}>
  <Header />
  <ThemeProvider theme={compact}>
    <Payments />
  </ThemeProvider>
</ThemeProvider>
```

## 7. Your own component

A component of the app can use the same system. The theme can then change it by its name.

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

If the component is one element without own props, `createPart` is enough. Declare its name first, because `createPart` takes only names that the theme knows:

```tsx
import { createPart, type PartProps } from "@romardoinog/harmos-ui";

declare module "@romardoinog/harmos-ui/components" {
  interface ThemeComponents {
    PriceRow: PartProps<"div">;
  }
}

export const PriceRow = createPart("PriceRow", "div", "flex gap-2");
```

## 8. What each component lets you change

**Parts** are the keys of `classes`, in the theme and as a prop. **Look** lists the props that a theme variant can match. `color` takes `primary`, `secondary`, `success`, `warning`, `error`, `info`, `inherit` and your own colours.

### Inputs

| Name in the theme | Parts | Look |
|---|---|---|
| `Autocomplete` | `root` `label` `box` `input` `helperText` `chip` `action` `popup` `list` `option` `empty` | `variant` `color` `size` `fullWidth` `multiple` `error` `disabled` |
| `Button` | `root` `startIcon` `endIcon` | `variant` `color` `size` `fullWidth` `loading` `disabled` |
| `ButtonGroup` | `root` | `variant` `color` `size` `orientation` `fullWidth` |
| `Calendar` | `root` `month` `caption` `nav` `weekday` `day` | `color` |
| `Checkbox`, `Radio` | `root` `indicator` | `color` `size` |
| `DatePicker` | `root` `label` `box` `input` `helperText` `icon` `clear` `popup` | `variant` `color` `size` `fullWidth` `error` `disabled` |
| `Fab` | `root` | `variant` `color` `size` |
| `FormControl` | `root` `label` `helperText` | `error` |
| `FormControlLabel` | `root` `label` | `labelPlacement` |
| `FormGroup` | `root` | |
| `IconButton` | `root` | `color` `size` `edge` |
| `InputOTP` | `root` `label` `group` `box` `separator` `helperText` | `color` `size` `mask` `error` `disabled` |
| `Label` | `root` | `required` |
| `NativeSelect` | `root` `label` `box` `input` `helperText` `icon` | `variant` `color` `size` `fullWidth` `error` `disabled` |
| `NumberField` | `root` `label` `box` `input` `helperText` `step` | `variant` `color` `size` `fullWidth` `error` `disabled` |
| `Questionnaire` | `root` `progress` `title` `description` `options` `option` `other` `error` `actions` | |
| `RadioGroup` | `root` | `row` |
| `Rating` | `root` `icon` | `color` `size` `readOnly` |
| `Select` | `root` `label` `box` `input` `helperText` `icon` `popup` `list` `option` | `variant` `color` `size` `fullWidth` `error` `disabled` |
| `Slider` | `root` `label` `value` `control` `track` `indicator` `thumb` `mark` | `color` `size` |
| `Switch` | `root` `thumb` | `color` `size` |
| `TextField` | `root` `label` `box` `input` `helperText` | `variant` `color` `size` `fullWidth` `error` `disabled` |
| `ToggleButton` | `root` | `color` `size` |
| `ToggleButtonGroup` | `root` | `orientation` |
| `TransferList` | `root` `list` `title` `actions` | |

### Data display

| Name in the theme | Parts | Look |
|---|---|---|
| `Avatar` | `root` `image` | `variant` `color` `size` |
| `AvatarGroup` | `root` | `size` |
| `Badge` | `root` `badge` | `variant` `color` |
| `Chip` | `root` `label` `delete` | `variant` `color` `size` `disabled` |
| `CodeBlock` | `root` `header` `title` `content` `line` `lineNumber` `copy` | `wrap` |
| `Divider` | `root` | `variant` `orientation` |
| `Empty` | `root` `icon` `title` `description` `actions` | `variant` |
| `Item` | `root` `media` `title` `description` `actions` `header` `footer` | `variant` `size` |
| `ItemGroup` | `root` | `divided` |
| `Kbd`, `KbdGroup` | `root` | |
| `List`, `ListSubheader`, `ListItemIcon`, `ListItemAvatar` | `root` | |
| `ListItem` | `root` `secondaryAction` | `disablePadding` `divider` |
| `ListItemButton` | `root` | `color` `selected` `dense` |
| `ListItemText` | `root` `primary` `secondary` | |
| `SvgIcon` | `root` | `color` `fontSize` |
| `Table` | `root` | `size` `stickyHeader` |
| `TableContainer`, `TableHead`, `TableBody`, `TableFooter` | `root` | |
| `TableRow` | `root` | `hover` `selected` |
| `TableCell` | `root` | `align`, and from the table around it: `isHead` `size` `stickyHeader` |
| `TableSortLabel` | `root` `icon` | `active` `direction` |
| `TablePagination` | `root` `pageSize` `range` `actions` | |
| `Tooltip` | `root` | `placement` |
| `Trace` | `root` | |
| `TraceItem` | `root` `line` `icon` `title` `description` `details` | `status` |
| `Typography` | `root` | `variant` `color` `align` `gutterBottom` `noWrap` |

### Chat

| Name in the theme | Parts | Look |
|---|---|---|
| `Attachment` | `root` `media` `title` `description` `progress` `actions` | `state` `size` `orientation` |
| `AttachmentGroup`, `BubbleGroup`, `MessageGroup`, `MessageScrollerItem` | `root` | |
| `Bubble` | `root` `content` `reactions` | `variant` `color` `align` |
| `Marker` | `root` `icon` `content` | `variant` `loading` |
| `Message` | `root` `avatar` `header` `content` `footer` | `align` |
| `MessageScroller` | `root` `viewport` `content` `jump` | |

### Feedback

| Name in the theme | Parts | Look |
|---|---|---|
| `Alert` | `root` `icon` `message` `action` | `variant` `severity` |
| `AlertDialog` | `root` `backdrop` `viewport` | `maxWidth` |
| `AlertTitle`, `Backdrop` | `root` | |
| `CircularProgress` | `root` `svg` `track` `circle` | `variant` `color` |
| `Dialog` | `root` `backdrop` `viewport` | `maxWidth` `fullScreen` |
| `DialogTitle`, `DialogContent`, `DialogContentText`, `DialogActions` | `root` | |
| `LinearProgress` | `root` `track` `bar` | `color` |
| `Skeleton` | `root` | `variant` `animation` |
| `Snackbar` | `root` `toast` | |

### Surfaces

| Name in the theme | Parts | Look |
|---|---|---|
| `Accordion`, `AccordionActions` | `root` | |
| `AccordionItem` | `root` `summary` `icon` `panel` `details` | `disabled` |
| `AppBar` | `root` | `color` `position` |
| `Card` | `root` | `variant` `elevation` `square` |
| `CardHeader` | `root` `title` `subheader` `action` | |
| `CardContent`, `CardActions`, `CardMedia`, `CardActionArea` | `root` | |
| `Collapsible` | `root` `panel` | |
| `Paper` | `root` | `variant` `elevation` `square` |
| `Toolbar` | `root` | `variant` `disableGutters` |

A `Card` is a `Paper`, so a change to `Paper` reaches every card.

### Navigation

| Name in the theme | Parts | Look |
|---|---|---|
| `BottomNavigation` | `root` | `color` `position` |
| `BottomNavigationAction` | `root` `icon` `label` | |
| `Breadcrumbs` | `root` `list` `item` `separator` | |
| `Command` | `root` `input` `list` `group` `groupLabel` `option` `icon` `shortcut` `empty` | |
| `CommandDialog` | the parts of `Command`, `backdrop` `viewport` | |
| `ContextMenu` | `root` | |
| `Drawer` | `root` `backdrop` `viewport` `content` `handle` | `variant` `anchor` |
| `Link` | `root` | `color` `underline` |
| `Menu` | `root` | `placement` |
| `MenuItem` | `root` `icon` | `color` |
| `MenuCheckboxItem`, `SubMenu` | `root` `icon` | |
| `Menubar` | `root` | `orientation` |
| `MenubarMenu` | `root` | |
| `NavigationMenu` | `root` `list` `popup` | `orientation` |
| `NavigationMenuItem` | `root` `icon` `content` | `active` |
| `NavigationMenuLink` | `root` `icon` `title` `description` | `active` |
| `Pagination` | `root` `list` `item` `gap` | `color` `size` `disabled` |
| `Sidebar` | `root` `header` `content` `footer` | `side` `variant` `collapsible` |
| `SidebarGroup` | `root` `label` | |
| `SidebarItem` | `root` `icon` `label` `badge` `list` | `selected` `disabled` |
| `SidebarProvider`, `SidebarInset`, `SidebarTrigger` | `root` | |
| `SpeedDial` | `root` `icon` `actions` | `color` |
| `SpeedDialAction` | `root` `label` `icon` | |
| `Stepper` | `root` | `color` `orientation` |
| `Step` | `root` `icon` `line` `label` `optional` `content` | |
| `Tabs` | `root` `list` `indicator` | `variant` `color` `orientation` |
| `Tab`, `TabPanel` | `root` | |

### Layout and floating parts

| Name in the theme | Parts | Look |
|---|---|---|
| `AspectRatio`, `Box`, `ImageList`, `Masonry`, `ResizablePanel`, `Timeline` | `root` | |
| `Stack` | `root` | `alignItems` `justifyContent` `flexWrap` |
| `Carousel` | `root` `viewport` `slide` `arrow` `dots` `dot` | `orientation` |
| `Container` | `root` | `maxWidth` `disableGutters` |
| `Grid` | `root` | `container` |
| `HoverCard` | `root` | `placement` |
| `ImageListItem` | `root` `bar` `title` `subtitle` | |
| `Popover` | `root` | `placement` |
| `ResizableGroup` | `root` | `orientation` |
| `ResizableHandle` | `root` `grip` | `withGrip` |
| `ScrollArea` | `root` `viewport` `scrollbar` `thumb` | `orientation` |
| `TimelineItem` | `root` `opposite` `line` `dot` `content` | `variant` `color` |

### Dates

Set the language of every calendar and date field once. The language comes from `react-day-picker`, so add that package to the app:

```tsx
import { createTheme } from "@romardoinog/harmos-ui";
import { ja } from "react-day-picker/locale";

createTheme({
  components: {
    Calendar: { defaultProps: { locale: ja } },
    DatePicker: { defaultProps: { locale: ja } },
  },
});
```

### Without a place in the theme

These have no look of their own: `ClickAwayListener`, `DialogClose`, `DirectionProvider`, `DrawerClose`, `Modal`, `NoSsr`, `Popper`, `Portal`, `TextareaAutosize`, the hooks `useDirection`, `useMediaQuery` and `useSidebar`, and the transitions `Fade`, `Grow`, `Slide`, `Zoom` and `Collapse`. Use their `className` where they have one.
