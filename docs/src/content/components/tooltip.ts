import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "tooltip",
  title: "Tooltip",
  group: "Data display",
  summary:
    "A tooltip shows a short text on hover and on keyboard focus, for example the name of an icon button. Because a touch screen has no hover, use `Popover` for a text that a person must read.",
  api: ["Tooltip"],
  examples: [
    {
      file: "IconButtons",
      title: "Icon buttons",
      text: "`title` is the text. An `IconButton` needs an `aria-label`: give it the same text, and the tooltip adds no description. A button with a text keeps that text as its name.",
    },
    {
      file: "Placements",
      title: "Placement",
      text: "`placement` sets the side. If there is no space on that side, the tooltip opens on another side.",
    },
    {
      file: "Delay",
      title: "Delay",
      text: "`enterDelay` is the delay before the tooltip opens, in milliseconds. The default is 400.",
    },
    {
      file: "OnDisabledButton",
      title: "On a disabled button",
      text: "A disabled button gets no pointer events. Put a `span` around it. For the keyboard, set `focusableWhenDisabled`.",
    },
    {
      file: "Controlled",
      title: "Controlled",
      text: "With `open`, the app shows and hides the tooltip. Here, the tooltip shows for a short time and says if the copy was successful.",
    },
  ],
} satisfies ComponentDoc;
