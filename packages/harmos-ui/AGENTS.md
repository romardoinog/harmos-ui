# HARMOS UI for AI agents

HARMOS UI is a design system that any AI agent can understand and use. It is a set of React components, built on Base UI and Tailwind CSS. The components and the theme hold the class names, so a screen stays short and a new look is a small edit. Read this file before you write or change a screen in an app that uses `@romardoinog/harmos-ui`.

## Set up the app once

1. Import the styles in the CSS file of the app. The first two lines are required. Without them, the components have no look, and no build error tells you.

   ```css
   @import "tailwindcss";
   @import "@romardoinog/harmos-ui/styles.css";
   @import "@romardoinog/harmos-ui/baseline.css"; /* The page rules. Leave it out only if the app has its own. */
   ```

2. Put the providers around the app:

   ```tsx
   import { SnackbarProvider, ThemeProvider } from "@romardoinog/harmos-ui";
   import { theme } from "./theme";

   <ThemeProvider theme={theme}>
     <SnackbarProvider>
       <App />
     </SnackbarProvider>
   </ThemeProvider>;
   ```

   `useSnackbar` throws an error without `SnackbarProvider`, and the type-check does not find that. `ThemeProvider` is needed only if the app has a theme.

3. Load a font. The default is Mona Sans, and the package does not include it. Install `@fontsource-variable/mona-sans` and import it in the CSS file, or set `--font-sans` to the font of the app. Without either, the page shows the font of the system.

## The main rule

**The theme owns the look. A screen only picks components and props.**

If a screen needs class names to look right, the theme or a variant is missing something. Fix it there, so that every screen gets the fix.

Before you style anything, take the first step that works:

1. **Use a component** from the list below. Don't build a button, field, card or dialog from a `div`.
2. **Use its props:** `variant`, `color` and `size`.
3. **Change the theme** if every use must look different.
4. **Add a variant** to the theme if the same look appears on more than one screen.
5. **Write an own component** with `createStyles` if the app needs a part that HARMOS UI lacks, or if a part must look entirely different. Don't replace the look of a component with a long `className`.
6. **Use `className`** only for place and layout, never for the look.

| Allowed in `className` | Belongs in the theme |
|---|---|
| Width, height and margin: `w-full`, `mt-4` | Colours: `bg-*`, `text-ink`, `border-line` |
| The place in a parent: `justify-between`, `text-start`, `col-span-2` | Corners: `rounded-*` |
| The padding of a page `Container`: `py-8` | Shadows and borders |
| Showing by width: `hidden md:table-cell` | Font, text size and weight |

For your own layout elements, the token classes [below](#tokens) are allowed too.

| Change | Where |
|---|---|
| A colour, the font or the corners, everywhere | CSS variables in the CSS file of the app |
| A default prop, everywhere | `defaultProps` in the theme |
| The look of one component, everywhere | `classes` in the theme |
| The look of some uses, for example red outlined buttons | `variants` in the theme |
| A new name for a look, for example `dashed` | `variants` and a type |
| A new colour, for example `brand` | a `tone-brand` class and a type |
| The place or the layout of one use | `className` |

```tsx
// Wrong: the look is on the screen, and the next screen must copy it.
<Button className="rounded-lg bg-blue-600 px-6 text-white hover:bg-blue-700">Save</Button>

// Right: the props pick a look, and the theme decides what it is.
<Button variant="contained">Save</Button>

// Right: the class sets only the width.
<Button variant="contained" className="w-full">Save</Button>
```

Never write these on a screen:

- A hex colour, or a palette class such as `bg-blue-600`. Use `color`, or a token class from the table below.
- `!important`, or a `dark:` class. The tokens change with the mode.
- A `style` prop for a colour, a corner or a font.
- A copy of a component of HARMOS UI, or an edit inside `node_modules`.

## Change the whole design

Keep the design of the app in two files. No screen changes when the design changes.

**1. The CSS file of the app** holds the colours, the font and the corners. This example makes the brand teal and the corners smaller than the default ones, which are in the table of `CUSTOMIZING.md`. Add it below the imports, and leave out what stays as it is:

```css
@theme {
  --color-cobalt: #115e59; /* The fill of `primary`. */
  --color-cobalt-deep: #0b4a46; /* The same fill under the pointer. */
  --color-cobalt-bright: #5eead4; /* `primary` as text in dark mode. */
  --font-sans: "Inter", sans-serif;

  /* Each corner keeps the factor `var(--corner-scale, 1)`. */
  --radius-xs: calc(0.0625rem * var(--corner-scale, 1)); /* Thin bars, for example LinearProgress. */
  --radius-sm: calc(0.125rem * var(--corner-scale, 1)); /* Link, text Skeleton. */
  --radius-md: calc(0.1875rem * var(--corner-scale, 1)); /* Checkbox, small Switch, xs Chip, Kbd. */
  --radius-lg: calc(0.25rem * var(--corner-scale, 1)); /* Switch, xs Button and IconButton, sm Chip, Badge, Tooltip, days of a Calendar. */
  --radius-xl: calc(0.3125rem * var(--corner-scale, 1)); /* Small fields, sm Button and IconButton, md Chip. */
  --radius-2xl: calc(0.375rem * var(--corner-scale, 1)); /* Fields, menus, md and lg Button and IconButton, lg Chip, Alert. */
  --radius-3xl: calc(0.5rem * var(--corner-scale, 1)); /* Card, Dialog, Drawer, TableContainer. */
}

@layer base {
  :root {
    /* A dark brand colour needs a lighter fill on a dark page. */
    @variant mode-dark {
      --color-cobalt: #0f766e;
      --color-cobalt-deep: #115e59;
    }
  }
}
```

- `mode-dark` covers both ways to get dark mode: `data-theme="dark"` on `<html>`, and the setting of the system. Write each dark value once, inside it.

- For another character, for example thick borders, flat blocks or glass, change the [style settings](#style-settings) before you write classes in the theme.
- To change the corners of the app, set every step. With only some of them, small and large controls do not match.
- Never write a radius without its factor, for example `--radius-2xl: 0.375rem`. The corner of an inner part, for example a menu item, subtracts a scaled value from it, so the two curves would not run parallel.
- For straight corners everywhere, leave the radii out and write `:root { --corner-scale: 0; }` outside `@layer`.
- The fill of `primary` is the same in both modes unless you set it for dark mode. It needs 3:1 contrast against `--color-card`, and its text needs 4.5:1. For a light fill such as yellow, set `--color-on-cobalt` to a dark colour.
- `info` follows `--color-accent`, the colour of `primary` as text. For a light fill such as yellow, set `--color-accent` to a dark colour in light mode too, or text and outlined buttons are hard to read. If the brand is green, `primary` and `success` look alike, so change `--color-pass` or use an icon and a word too.

### Style settings

These variables change the character of every component at once. Set them in `@theme`, and the ones that differ per mode in `mode-dark` too. The default keeps the look of HARMOS UI.

| Setting | Default | Changes |
|---|---|---|
| `--default-border-width` | `1px` | The width of the borders of blocks, windows and controls. `Checkbox`, `Radio`, `Stepper` and `Timeline` are never thinner than their own 1.5px or 2px. Lines that connect steps stay 1px. Set it only in `@theme`, because Tailwind writes its value into the classes |
| `--color-edge` | `--color-line` | The outer border of cards, `TableContainer`, `Accordion`, `Attachment`, `Command`, `Menubar`, `TransferList`, dialogs, menus and `Drawer`. `--color-line` stays for lines inside a block and for small parts |
| `--color-control-edge` | the border of the control | The border of `contained` and `outlined` buttons, the line between the `contained` buttons of a `ButtonGroup`, `Chip`, `Alert` (also in a snackbar), `Avatar`, `Switch`, `ToggleButton` and `filled` fields. `--color-field` stays for `outlined` fields |
| `--card-shadow` | none | Outlined `Card` and `Paper`, `TableContainer` |
| `--control-shadow` | none | `contained` and `outlined` buttons, `outlined` and `filled` fields |
| `--press-offset` | `0px` | How far a `contained` or `outlined` button moves right and down while it is pressed |
| `--control-shadow-pressed` | `--control-shadow` | The shadow of the same button while it is pressed |
| `--overlay-shadow` | `--shadow-xl` | `Dialog`, `AlertDialog`, `CommandDialog` |
| `--drawer-shadow` | `--overlay-shadow` | `Drawer`. A shadow with a direction must point into the page: `-8px 0 0` for a drawer on the right |
| `--drawer-border-width` | `0px` | The border of a `Drawer` on the side of the page |
| `--drawer-padding` | `0px` | The room inside a `Drawer`. A `Sidebar` keeps its own |
| `--popup-shadow` | `--shadow-lg` | Menus, select lists, popovers, `Snackbar` |
| `--color-overlay` | `--color-card` | The fill of windows, menus and messages |
| `--color-field-fill` | `--color-card` | The fill of `outlined` fields and of `InputOTP` |
| `--color-backdrop` | dark, 45% | The page behind a window |
| `--card-filter`, `--overlay-filter` | `none` | A blur behind a see-through fill: `blur(16px)` |
| `--card-padding` | `1.25rem` | The room inside `CardHeader`, `CardContent` and `CardActions` |
| `--overlay-padding` | `1.5rem` | The room at the sides of the parts of a `Dialog` |
| `--cell-padding`, `--cell-padding-y` | `1rem`, `0.75rem` | The room in a `TableCell`: at the sides, and above and below. The second one sets the height of a row. A small table takes less of both |
| `--label-weight` | `500` | The weight of buttons, chips, labels, header cells and the titles of rows |
| `--font-heading` | the font of the text | `Typography` `h1` to `h6`, and the titles of cards, dialogs, `Empty` and `Questionnaire` |
| `--heading-weight`, `--display-weight` | `600`, `700` | The weight of titles, and of `h1` and `h2` |
| `--focus-width`, `--focus-offset` | `2px` | The keyboard ring of the controls |
| `--field-focus-width` | `1px` | The ring of a field |
| `--focus-color` | the colour of the control | The colour of both rings |
| `--color-on-cobalt` | `--color-snow` | Text on the `primary` fill |

A `text` button and an `IconButton` have no border, shadow or pressed look, whatever the settings say. They stand close to other text, for example in a table row, and a box would crowd it.

To style only the header cells of a table, match them in the theme: `TableCell: { variants: [{ props: { isHead: true }, classes: { root: "text-ink" } }] }`.

A flat look needs only `none`-like shadows: `0 0 #0000`. For see-through cards, make `--color-card` itself see-through only after you check the small solid parts, for example the knob of a `Switch`; the safe way is `Card: { classes: { root: "bg-card/70" } }` with `--card-filter`.

**2. One theme file**, for example `src/theme.ts`, holds the defaults and the variants:

```tsx
import { createTheme } from "@romardoinog/harmos-ui";

declare module "@romardoinog/harmos-ui/Button" {
  interface ButtonVariantOverrides {
    dashed: true;
  }
}

export const theme = createTheme({
  components: {
    Button: {
      defaultProps: { size: "small" },
      variants: [
        {
          props: { variant: "dashed" },
          classes: {
            root: "border-dashed border-(--tone-text)/60 text-(--tone-text)",
          },
        },
      ],
    },
    TextField: { defaultProps: { size: "small" } },
  },
});
```

Put `<ThemeProvider theme={theme}>` around the app once. Create the theme outside a component, so that it stays the same object on each render.

A variant reads the colour from `--tone`, `--tone-hover`, `--on-tone` and `--tone-text`. It then works with every value of `color`.

**Compact controls:** set `defaultProps: { size: "small" }` for each component that the app uses and that has a `size`: `Attachment`, `Autocomplete`, `Avatar`, `AvatarGroup`, `Button`, `ButtonGroup`, `Checkbox`, `Chip`, `DatePicker`, `Fab`, `IconButton`, `InputOTP`, `Item`, `NativeSelect`, `NumberField`, `Pagination`, `Radio`, `Rating`, `Select`, `Slider`, `Switch`, `Table`, `TextField` and `ToggleButton`. For a `DataTable`, set `density: "compact"` and `disableDensitySelector: true`. For less room in a card, set `--card-padding: 1rem`. On a touch screen, buttons and fields stay at least 44px high.

[CUSTOMIZING.md](./CUSTOMIZING.md) has the rest: a new colour, dark mode, a theme for one page, an own component, and the parts of each component.

## Tokens

For a layout of your own, use these Tailwind classes and no other colours:

| Class | Use |
|---|---|
| `bg-surface` | The page |
| `bg-card` | A raised block |
| `bg-panel` | A quiet block |
| `text-ink`, `text-muted` | Text, and quiet text |
| `text-accent` | The accent as text |
| `border-line` | A thin line |
| `text-pass`, `text-review`, `text-stop` | Success, warning and error |

## Design rules

- Use one `contained` button per block. The other buttons are `outlined` or `text`.
- Use `color` for a meaning, and not for decoration: `error` for a delete, `success` for a good result, `secondary` for neutral. In a scale such as priority, colour only the level that needs action.
- Set text with `Typography` and its `variant`. Use one `h1` per page. The title of `CardHeader` and `Empty` is an `h2`: pass `headingLevel={3}` if it stands below another `h2`.
- Set the room between blocks with the `spacing` of `Stack` and `Grid`, and not with margins on each child. Align them with `alignItems`, `justifyContent` and `flexWrap` of `Stack`. One step is 4px, so `spacing={4}` is 16px.
- Don't put a `Card` inside a `Card`. Use a heading and room first, and a card only for one separate thing.
- Keep the page clean: no gradients, no decoration and no pill shapes, unless the user asks for another style. Then put that style in the two files.
- Start with the phone. Give one value per width to the `direction` of `Stack`, `direction={{ xs: "column", md: "row" }}`, and to the `size` of a `Grid` item, `size={{ xs: 12, md: 6 }}`.
- Show each state: `Skeleton` while the page loads, `Empty` without data, `Alert` for an error.
- Give each `IconButton` an `aria-label` or an `aria-labelledby`. The type requires one of them. Inside a `Tooltip`, give the button the text of the tooltip as its `aria-label`. Give each field a `label`.

## Pick a component

| Need | Use | Not |
|---|---|---|
| An action | `Button`; `IconButton` for a known icon | `Chip`, a `div` with `onClick` |
| A link that looks like a button | `Button` with `href` or `render` | a `Button` that calls the router |
| Text input | `TextField` | an `input` with classes |
| One choice from a short list | `Select`, or `RadioGroup` for two to four | |
| One choice from a long list | `Autocomplete` | `Select` |
| A number with small steps | `NumberField` | `TextField type="number"` |
| A yes or no that a form saves | `Checkbox` in a `FormControlLabel` | `Switch` |
| A setting that works at once | `Switch` | `Checkbox` |
| A date | `DatePicker` | a `TextField` |
| A start and an end date | one `DatePicker range`, or two with `minDate` on the second | two without a limit |
| A file or a picture | an `outlined` `Button` that opens a hidden `<input type="file">` | |
| A label for a group of checkboxes | `FormControl` | |
| A block with a title and actions | `Card` and its parts | |
| A plain block | `Paper` | |
| A few rows to read | `Table` | |
| Many rows to sort, search, page or select | `DataTable` of `@romardoinog/harmos-ui-data-table`. It is a separate package: if the app lacks it, ask before you add it. After you add it, put `@import "@romardoinog/harmos-ui-data-table/styles.css";` after the HARMOS UI styles in the CSS file, or the table has missing styles and no error tells you. Then read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` | |
| Up to about 30 rows with a search or a filter | `Table` with a `TextField` and a `Select` above it | |
| The details of one row | `Drawer` with `anchor="right"`, opened by a `Button` in the row | `onClick` on the `TableRow`, a `Link` |
| Rows with a picture, a text and actions, for example members | `ItemGroup` | `Table` |
| Short items of one line | `List` | |
| A short state or a role, for example "Paid" or "Admin" | `Chip` | `Badge` |
| A count on an icon | `Badge` | `Chip` |
| A form or a question over the page | `Dialog` | |
| A confirmation before a delete | `AlertDialog` | `Dialog` |
| A panel at the edge | `Drawer` | |
| A list of actions at a button | `Menu` | `Popover` |
| A short hint | `Tooltip` | |
| A message that goes away | `useSnackbar`, inside the `SnackbarProvider` of the app | `Alert` |
| A message that stays, for example a failed save | `Alert` | |
| An error of one field | `error` and `helperText` of the field | `Alert` |
| Views of equal weight | `Tabs` | `Accordion` |
| The pages of an app | `Sidebar`; `BottomNavigation` on a phone | |
| The width of a page | `Container` | |
| One row or one column | `Stack` | `Grid` |
| Rows and columns | `Grid` | |

This table is not the full list. `./dist/index.d.ts` names every export and its file. Read the `.d.ts` file of a component for its props before you use it, and don't guess a prop from another library. By default, `size` is `medium` (`large` for `Fab`), a `Button` is `text` and a field is `outlined`. `Button`, `ButtonGroup`, `Chip` and `IconButton` take the sizes `xs`, `sm`, `md` and `lg`. For these four, `small`, `medium` and `large` still work and equal `sm`, `md` and `lg`. A part is in the file of its parent: `DialogTitle` is in `./dist/components/Dialog.d.ts`. The one exception is `SidebarGroup`, which is in `./dist/components/SidebarItem.d.ts`.

[EXAMPLES.md](./EXAMPLES.md) has complete code for a form with errors, a list with details, a confirmation before a delete, and a row of settings. Read the one that is closest to your screen first.

## Names to use here

HARMOS UI has its own names and values. Nothing in the left column works here.

| Don't write | Write |
|---|---|
| `sx` | the theme, or `className` for the place |
| `component={Link}` | `render={<Link to="…" />}` |
| `slotProps`, `styleOverrides` | `classes` |
| a prefix before the name of a component in the theme | the plain name, for example `Button` |
| `<Select><MenuItem /></Select>` | `<Select options={[{ value, label }]} />` |
| `event.target` in `onChange` of `Select`, `Checkbox`, `Switch` or `NumberField` | the second argument: `(event, value) => …`. The value of a `Select` or a `NumberField` can be `null` |
| `(event, date) => …` in `onChange` of `DatePicker` | only the value: `(date) => …` |
| `<Tabs><Tab /></Tabs>` | `<Tabs tabs={<Tab value="…" label="…" />}>` with a `TabPanel` of the same `value` per tab |
| `<AccordionSummary>` | `<AccordionItem value="…" summary="…">` |
| `filterOptions={(options) => options}` of `Autocomplete`, for options from a server | `disableFilter` |
| `<Snackbar open>` | `useSnackbar().enqueueSnackbar({ message })` |
| `alignItems="flex-start"` of `Stack` | `alignItems="start"`, and the same for `end` and `justifyContent` |
| a component for the page rules | `baseline.css` |

Use the icon library of the app. `@romardoinog/harmos-ui/icons` holds only the icons that the components draw themselves, for example an arrow and a check mark.

## Check your work

1. Run the type-check. It finds a `variant`, `color` or `size` that does not exist.
2. Read each `className` that you wrote. If it sets a colour, a corner, a font or a shadow, move it to the theme.
3. Look at the screen on a phone and on a computer, in light and in dark mode.
