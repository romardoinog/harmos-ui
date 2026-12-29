import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "app-bar",
  title: "AppBar",
  aliases: ["App bar"],
  group: "Surfaces",
  summary:
    "The app bar is the bar at the top of an app. It contains the title, the menu button and the main actions. For the main screens on a phone, add a `BottomNavigation`.",
  api: ["AppBar", "Toolbar"],
  examples: [
    {
      file: "TitleAndActions",
      title: "Title and actions",
      text: "Put a `Toolbar` in the bar. It puts the menu button, the title and the actions in one row. `ms-auto` moves the actions to the end.",
    },
    {
      file: "Colours",
      title: "Colours",
      text: '`default` is the colour of a card. In a coloured bar, set `color="inherit"` on each button. The button then uses the text colour of the bar.',
    },
    {
      file: "SearchBar",
      title: "Search field",
      text: 'A `TextField` with `size="small"` fits in the bar. The `dense` variant makes the toolbar lower.',
    },
    {
      file: "AccountMenu",
      title: "Account menu",
      text: "Put a `Badge` with the new messages in the bar. Also add a `Menu` that opens at the picture of the person.",
    },
    {
      file: "Sticky",
      title: "Position",
      text: "`sticky` is the default: the bar stays at the top while the content scrolls. `fixed` removes the bar from the page layout. With `static`, the bar scrolls with the content.",
    },
  ],
} satisfies ComponentDoc;
