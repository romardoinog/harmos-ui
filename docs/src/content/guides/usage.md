The components share their prop names. If you know one component, you know most of the next one.

## Look: variant, color and size

Three props set the look of most components.

| Prop      | Values                                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| `variant` | Different for each component, for example `text`, `outlined` and `contained` on a [Button](/components/button) |
| `color`   | `primary`, `secondary`, `success`, `warning`, `error`, `info` and `inherit`                                    |
| `size`    | `small`, `medium` and `large`. Four components name them `xs`, `sm`, `md` and `lg`                             |

[Button](/components/button), [ButtonGroup](/components/button-group), [IconButton](/components/icon-button) and [Chip](/components/chip) take the sizes `xs`, `sm`, `md` and `lg`. For these four, `small`, `medium` and `large` still work and equal `sm`, `md` and `lg`. Every other component takes `small`, `medium` and `large`, and some take only two of them.

```tsx
import { Button } from "@romardoinog/harmos-ui";

<Button variant="outlined" color="error" size="sm">
  Delete
</Button>;
```

Every component comes from `@romardoinog/harmos-ui`. A sample with no import line takes its components from there.

The API Reference section of each component page lists the values that the component accepts and their defaults.

## Change one use

`className` changes the root of a component.

```tsx
<Button className="w-full">Save</Button>;
```

`classes` changes the inner parts. The API Reference section of each component lists its parts.

```tsx
<TextField label="Name" classes={{ box: "bg-panel", input: "font-mono" }} />;
```

Your class removes a class of the component that sets the same thing. You do not need `!important`.

## Change the element

`render` replaces the HTML element. Use it for the link of a router. In the sample, `Link` comes from TanStack Router. Import the link component of your own router in its place.

```tsx
import { Link } from "@tanstack/react-router";
import { Button } from "@romardoinog/harmos-ui";

<Button render={<Link to="/tenants" />}>Tenants</Button>;
```

For a plain link, pass `href`:

```tsx
<Button href="/tenants">Tenants</Button>;
```

## Events

On most components, `onChange` receives the event first and the new value second.

```tsx
import { useState } from "react";
import { Checkbox, Select } from "@romardoinog/harmos-ui";

const CITIES = [
  { value: "cebu", label: "Cebu" },
  { value: "davao", label: "Davao" },
];

export default function CityForm() {
  const [hasAgreed, setHasAgreed] = useState(false);
  const [city, setCity] = useState<string | null>(null);
  return (
    <>
      <Checkbox
        aria-label="I agree"
        checked={hasAgreed}
        onChange={(_event, isChecked) => setHasAgreed(isChecked)}
      />
      <Select
        label="City"
        options={CITIES}
        value={city}
        onChange={(_event, next) => setCity(next)}
      />
    </>
  );
}
```

[TextField](/components/text-field) is a normal input, so its `onChange` receives only the event. A few components, for example [Pagination](/components/pagination) and [Date picker](/components/date-picker), pass only the new value. The API Reference section of each page shows the type of `onChange`.

## Icons

HARMOS UI has no icon set of its own. Pass an icon to any component that takes one. Use the icons of one set on a screen, because each set has its own line and size. A button that shows only an icon needs an `aria-label`, so that a screen reader can name it.

| Icon set                                         | Use it for                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------- |
| [Lucide](https://lucide.dev/icons/)              | The default. Simple icons without motion                                                |
| [Generative Icons](https://generativeicons.com/) | An app that wants motion. The icons of Generative Icons play when a pointer enters them |

Both draw lines with round ends and round corners, which match the corners of HARMOS UI. Both are free: Lucide has the ISC License and Generative Icons has the MIT License.

### Lucide

```tsx
import { Plus } from "lucide-react";

<Button startIcon={<Plus />}>Add tenant</Button>;
```

### Generative Icons

Save each icon as an SVG file in your app. `--weight 2.5` makes its lines about as thick as the ones of Lucide.

```bash
npx generative-icons search notification
npx generative-icons export bell --weight 2.5 --out src/icons/bell.svg
```

In an app with Vite, add the plugin `vite-plugin-svgr`. It turns the file into a component:

```tsx
import Bell from "./icons/bell.svg?react";

<Button startIcon={<Bell />}>Notify me</Button>;
```

The icon takes the colour and the size of the button. Keep the default style `outline`, because `solid` has no lines.

If the app uses TypeScript, add this line to a `.d.ts` file of the app, for example `src/vite-env.d.ts`. Without it, TypeScript does not know the import with `?react`:

```ts
/// <reference types="vite-plugin-svgr/client" />
```

If one page shows the same icon more than once, export one file for each place, and give each file its own `--id-prefix`. The motion uses the ids in the file, and an id must exist only once on a page.

The file plays its motion also for a person who asked the computer for less motion. For an icon that must follow that setting, use the component `AnimatedIcon` of `@lottiefiles/generative-icons-react`. It needs a colour as a hex value, so it does not follow the theme.

## Phone and computer

The components work with a finger and with a mouse. If a person uses a finger, buttons and fields are at least 44px high (large ones are 48px).

[Grid](/components/grid) and [Stack](/components/stack) accept one value for each screen width:

```tsx
<Stack direction={{ xs: "column", md: "row" }} spacing={4}>
  <Card />
  <Card />
</Stack>;
```

One step of `spacing` is 4px, the same step as in Tailwind.
