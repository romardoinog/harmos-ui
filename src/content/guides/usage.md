The components use the prop names of Material UI. If you know one component, you know most of the next one.

## Look: variant, color and size

Three props set the look of most components.

| Prop      | Values                                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| `variant` | Different for each component, for example `text`, `outlined` and `contained` on a [Button](/components/button) |
| `color`   | `primary`, `secondary`, `success`, `warning`, `error`, `info` and `inherit`                                    |
| `size`    | `small`, `medium` and `large`                                                                                  |

```tsx
<Button variant="outlined" color="error" size="small">
  Delete
</Button>;
```

The API section of each component page lists the values that the component accepts and their defaults.

## Change one use

`className` changes the root of a component. It replaces `sx`.

```tsx
<Button className="w-full">Save</Button>;
```

`classes` changes the inner parts. The API section of each component lists its parts.

```tsx
<TextField label="Name" classes={{ box: "bg-panel", input: "font-mono" }} />;
```

Your class removes a class of the component that sets the same thing. You do not need `!important`.

## Change the element

`render` replaces the HTML element. Use it instead of `component`. Use it for the link of a router.

```tsx
<Button render={<Link to="/tenants" />}>Tenants</Button>;
```

For a plain link, pass `href`:

```tsx
<Button href="/tenants">Tenants</Button>;
```

## Events

On most components, `onChange` receives the event first and the new value second.

```tsx
<Checkbox onChange={(event, isChecked) => setAgreed(isChecked)} />
<Select options={CITIES} onChange={(event, city) => setCity(city)} />
```

[TextField](/components/text-field) is a normal input, so its `onChange` receives only the event. A few components, for example [Pagination](/components/pagination) and [Date picker](/components/date-picker), pass only the new value. The API section of each page shows the type of `onChange`.

## Icons

Harmos UI has no icon set. Pass an icon from any library:

```tsx
import { Plus } from "lucide-react";

<Button startIcon={<Plus />}>Add tenant</Button>;
```

A button that shows only an icon needs an `aria-label`, so that a screen reader can name it.

## Phone and computer

The components work with a finger and with a mouse. If a person uses a finger, the controls grow to 44px.

[Grid](/components/grid) and [Stack](/components/stack) accept one value for each screen width:

```tsx
<Stack direction={{ xs: "column", md: "row" }} spacing={4}>
  <Card />
  <Card />
</Stack>;
```

One step of `spacing` is 4px, the same step as in Tailwind.
