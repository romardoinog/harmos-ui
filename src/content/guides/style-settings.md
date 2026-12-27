A style setting is a CSS variable that changes many components at the same time, for example the width of every border. Set it in the CSS file of the app, after the imports.

## Change the character of an app

This example gives an app thick dark borders and hard shadows. No component file and no page changes.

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

Change these settings first. Write classes in [the theme](/guides/theme) only for the things that these settings do not change.

## Borders

| Setting                  | Changes                                                                                                                   | Default                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `--default-border-width` | The borders of blocks, windows and controls, and the lines inside them                                                    | `1px`                     |
| `--color-edge`           | The outer border of cards, tables, windows and menus                                                                      | `--color-line`            |
| `--color-control-edge`   | The border of `contained` and `outlined` buttons, `Chip`, `Alert`, `Avatar`, `Switch`, `ToggleButton` and `filled` fields | the border of the control |
| `--drawer-border-width`  | The border of a `Drawer` on the side of the page                                                                          | `0px`                     |

Set `--default-border-width` only in `@theme`, because Tailwind writes its value into the classes. If the value is small, a `Checkbox`, a `Radio`, a `Stepper` and a `Timeline` keep their own thicker border.

An `outlined` field keeps `--color-field` as its border.

## Shadows and the look during a click

| Setting                    | Changes                                                            | Default            |
| -------------------------- | ------------------------------------------------------------------ | ------------------ |
| `--card-shadow`            | Outlined `Card` and `Paper`, and `TableContainer`                  | no shadow          |
| `--control-shadow`         | `contained` and `outlined` buttons, `outlined` and `filled` fields | no shadow          |
| `--control-shadow-pressed` | The shadow of the same button during a click                       | `--control-shadow` |
| `--press-offset`           | How far the same button moves right and down during a click        | `0px`              |
| `--overlay-shadow`         | `Dialog`, `AlertDialog` and `CommandDialog`                        | `--shadow-xl`      |
| `--drawer-shadow`          | `Drawer`                                                           | `--overlay-shadow` |
| `--popup-shadow`           | Menus, select lists, popovers and `Snackbar`                       | `--shadow-lg`      |

To remove a shadow, write `0 0 #0000`. Do not write `none`, because it also removes the ring of a class such as `ring-2`.

## Fills

| Setting              | Changes                                                                           | Default        |
| -------------------- | --------------------------------------------------------------------------------- | -------------- |
| `--color-overlay`    | Windows, menus and messages                                                       | `--color-card` |
| `--color-field-fill` | `outlined` fields and `InputOTP`                                                  | `--color-card` |
| `--color-backdrop`   | The page behind a window                                                          | dark, 45%      |
| `--color-on-cobalt`  | Text on the `primary` fill                                                        | `--color-snow` |
| `--card-filter`      | A blur behind the transparent fill of a card or a table, for example `blur(16px)` | `none`         |
| `--overlay-filter`   | The same blur behind a window, a menu or a message                                | `none`         |

## Room

| Setting             | Changes                                             | Default   |
| ------------------- | --------------------------------------------------- | --------- |
| `--card-padding`    | `CardHeader`, `CardContent` and `CardActions`       | `1.25rem` |
| `--overlay-padding` | The sides of the parts of a `Dialog`                | `1.5rem`  |
| `--drawer-padding`  | The inside of a `Drawer`. A `Sidebar` keeps its own | `0px`     |
| `--cell-padding`    | The sides of a `TableCell`                          | `1rem`    |
| `--cell-padding-y`  | The room above and below the text of a `TableCell`  | `0.75rem` |

A table with the size `small` uses less padding than these two values.

## Text

| Setting            | Changes                                                                     | Default              |
| ------------------ | --------------------------------------------------------------------------- | -------------------- |
| `--label-weight`   | Buttons, chips, labels, header cells and the titles of rows                 | `500`                |
| `--font-heading`   | `h1` to `h6`, and the titles of cards, dialogs, `Empty` and `Questionnaire` | the font of the text |
| `--heading-weight` | The weight of the same titles, except `h1` and `h2`                         | `600`                |
| `--display-weight` | The weight of `h1` and `h2`                                                 | `700`                |

Here, `h1` to `h6` are the variants of `Typography`.

## Focus

| Setting               | Changes                                             | Default                   |
| --------------------- | --------------------------------------------------- | ------------------------- |
| `--focus-width`       | The width of the ring that shows the keyboard focus | `2px`                     |
| `--focus-offset`      | The room between a control and its ring             | `2px`                     |
| `--field-focus-width` | The width of the ring of a field                    | `1px`                     |
| `--focus-color`       | The colour of both rings                            | the colour of the control |

## Values for dark mode

Write the values that differ in dark mode inside `mode-dark`:

```css
@layer base {
  :root {
    @variant mode-dark {
      --color-control-edge: #3a3f52;
    }
  }
}
```

For the colours, the font and the corners, read [Colours and dark mode](/guides/colours).
