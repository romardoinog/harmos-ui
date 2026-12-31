import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "bottom-navigation",
  title: "BottomNavigation",
  aliases: ["Bottom navigation"],
  group: "Navigation",
  summary:
    "A bar at the bottom of a phone with the three to five main screens of an app. On a wide screen, use a `Sidebar`.",
  api: ["BottomNavigation", "BottomNavigationAction"],
  examples: [
    {
      file: "Screens",
      title: "Main screens",
      text: "`value` is the name of the open screen, and `onChange` receives the selected name. The bar is `fixed` by default. These examples use `static` to keep the bar in the box.",
    },
    {
      file: "WithBadge",
      title: "Badge and colour",
      text: "To show a count, put a `Badge` around an icon. `color` sets the colour of the open screen.",
    },
    {
      file: "RouterLinks",
      title: "Links of a router",
      text: "Pass the link of your router to `render`, and get `value` from the address. The bar then needs no `onChange`. The link to `/` is `exact`. If it is not, the router marks it as open on every page.",
    },
  ],
} satisfies ComponentDoc;
