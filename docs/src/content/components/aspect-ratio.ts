import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "aspect-ratio",
  title: "AspectRatio",
  aliases: ["Aspect ratio"],
  group: "Layout",
  summary:
    "A box that keeps the same ratio of width and height at every width. Use it for a picture, a video or a map, so that the page does not move while the file loads. For a gallery, use `ImageList`.",
  api: ["AspectRatio"],
  examples: [
    {
      file: "Picture",
      title: "Picture",
      text: "The default ratio is 16 to 9. An `img`, a `video` or an `iframe` inside fills the box. The box hides the parts that do not fit.",
    },
    {
      file: "Ratios",
      title: "Ratios",
      text: "`ratio` is the width divided by the height. Use `1` for a square, and a number below 1 for a tall box.",
    },
    {
      file: "OtherContent",
      title: "Other content",
      text: "Other content does not fill the box automatically. Set the classes `absolute inset-0` on it, for example on a message about a missing picture.",
    },
  ],
} satisfies ComponentDoc;
