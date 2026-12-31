import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "carousel",
  title: "Carousel",
  group: "Layout",
  summary:
    "A carousel shows slides in a row, and a person moves between them with a finger, the arrows or the keyboard. Use it for a few pictures or cards of the same kind. If a person must see all of them at one time, use `ImageList` or `Grid`.",
  api: ["Carousel"],
  examples: [
    {
      file: "Pictures",
      title: "Pictures",
      text: "Each child is one slide. `aria-label` names the carousel for a screen reader. On the first slide, the back arrow is disabled. On the last slide, the next arrow is disabled.",
    },
    {
      file: "SeveralInView",
      title: "Several slides in view",
      text: "`slidesPerView` can change per breakpoint: here `1.2` on a phone, 2 from `sm` and 3 from `lg`. A number such as `1.2` shows a part of the next slide, so a person sees that there are more slides. To see it, make the window narrow. `spacing` counts in steps of 4 pixels.",
    },
    {
      file: "DotsAndLoop",
      title: "Dots and loop",
      text: "`showDots` adds one dot per position. If you set `loop`, the arrow after the last slide shows the first slide again.",
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: "A vertical carousel is 20rem high. Change the height with a class for the `viewport` part.",
    },
    {
      file: "Controlled",
      title: "Controlled slide",
      text: "`index` sets the slide. `onChange` receives the new slide, also after a swipe. Use them to show the position or to move the slides with your own buttons.",
    },
  ],
} satisfies ComponentDoc;
