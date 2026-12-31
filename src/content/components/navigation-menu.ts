import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "navigation-menu",
  title: "NavigationMenu",
  aliases: ["Navigation menu"],
  group: "Navigation",
  summary:
    "A navigation menu is the main menu of a website. It has links, and buttons that open a panel of links. For a list of actions, use `Menu`. For the pages of an app, use `Sidebar`.",
  api: ["NavigationMenu", "NavigationMenuItem", "NavigationMenuLink"],
  examples: [
    {
      file: "PanelsAndLinks",
      title: "Panels and links",
      text: "An item with children is a button that opens a panel. An item with `href` and no children is a link. If the bar is wider than the screen, it scrolls sideways.",
    },
    {
      file: "IconsAndText",
      title: "Icons and descriptions",
      text: "`NavigationMenuLink` accepts an `icon` and a `description`. `classes` with `content` sets the columns of the panel. Here the panel has two columns from `sm`, and one column on a phone.",
    },
    {
      file: "CurrentPage",
      title: "Current page",
      text: "`active` marks the page that the person is on, also for a screen reader. Pass the link of your router to `render`, so that the page changes without a reload.",
    },
    {
      file: "OwnContent",
      title: "Your own content",
      text: "The panel accepts any content, for example a picture beside the links.",
    },
    {
      file: "Vertical",
      title: "Vertical",
      text: 'With `orientation="vertical"`, the items are in one column, and a panel opens beside its item. If there is no space beside the item, the panel opens below it.',
    },
  ],
} satisfies ComponentDoc;
