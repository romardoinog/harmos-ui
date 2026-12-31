Colours, the font and the corners are CSS variables. Set them in the CSS file of the app, after the imports. Every component uses the new values.

## Change the colours and the font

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

| Variable                          | Use                                     |
| --------------------------------- | --------------------------------------- |
| `--color-cobalt`                  | The fill of `primary`                   |
| `--color-cobalt-deep`             | The fill of `primary` under the pointer |
| `--color-accent`                  | `primary` as text, and `info`           |
| `--color-cobalt-bright`           | The same text in dark mode              |
| `--color-surface`, `--color-card` | The page, and the blocks on it          |
| `--color-ink`, `--color-muted`    | Text, and muted text                    |
| `--color-line`, `--color-field`   | Thin lines, and the border of a field   |
| `--color-pass`                    | `success`                               |
| `--color-review`                  | `warning`                               |
| `--color-stop`                    | `error`                                 |
| `--color-on-cobalt`               | Text on the fill of `primary`           |
| `--font-sans`                     | The font                                |

Each variable is also a Tailwind class for your own code, for example `bg-card`, `text-muted` and `border-line`.

If the fill of `primary` is light, for example yellow, set `--color-on-cobalt` to a dark colour. Set `--color-accent` to a dark colour too, because `text` and `outlined` buttons use it for their text.

## Dark mode

`data-theme="dark"` or `data-theme="light"` on `<html>` sets the mode. Without it, the page uses the setting of the system.

```ts
document.documentElement.dataset.theme = "dark";
```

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

Dark mode starts from `data-theme` or from the setting of the system. `mode-dark` applies to both, so you write each value only once.

The fill of `primary` is the same in both modes. A dark brand colour is hard to see on a dark card. For dark mode, set a lighter `--color-cobalt` and `--color-cobalt-deep`.

## Corners

Also set the corners in `@theme`. One value works in every browser. Set each of the seven steps below. If you do not, small and large controls do not match. The theme also has `--radius-4xl` and `--radius-5xl`, and no component uses them.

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

If the browser supports squircles, `baseline.css` draws each corner as a squircle. A squircle looks sharper than a round corner of the same radius, so `baseline.css` sets `--corner-scale` to 1.75 there. Other browsers use the factor 1 and show a round corner of the same visual size. Keep the factor in each value, because the corner of an inner part subtracts a scaled value from it.

| Variable       | Default    | Use                                                    |
| -------------- | ---------- | ------------------------------------------------------ |
| `--radius-xs`  | `0.125rem` | Thin bars, for example `LinearProgress`                |
| `--radius-sm`  | `0.25rem`  | `Link` and the text `Skeleton`                         |
| `--radius-md`  | `0.375rem` | Small and medium `Checkbox`, small `Switch`, `Kbd`     |
| `--radius-lg`  | `0.5rem`   | Large `Checkbox`, `Switch`, small `Chip` and `Tooltip` |
| `--radius-xl`  | `0.75rem`  | Buttons and fields with the size `small`               |
| `--radius-2xl` | `1rem`     | Larger buttons and fields, menus, popovers and alerts  |
| `--radius-3xl` | `1.5rem`   | Cards, dialogs and tables                              |

If a part is near the edge of another part, it gets its corner from that other part. For example, the rows of a menu use `--radius-2xl`.

For straight corners everywhere, set the factor to 0. Write it outside `@layer`, so that it overrides `baseline.css`.

```css
:root {
  --corner-scale: 0;
}
```

Circles stay round, for example a radio button or an avatar.

For the borders, the shadows and the room, read [Style settings](/guides/style-settings). To change the look of one component only, use [the theme](/guides/theme).
