import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "sidebar",
  title: "Sidebar",
  group: "Navigation",
  summary:
    "A sidebar is the side menu of an app, beside the main part of the page. On a phone, it is a drawer that starts closed. The width of the screen decides this, not the width of the box around it. On a screen below 48rem, each example here opens a drawer over the full page. For a panel that is not a menu, use `Drawer`.",
  api: [
    "SidebarProvider",
    "Sidebar",
    "SidebarTrigger",
    "SidebarInset",
    "SidebarGroup",
    "SidebarItem",
    "useSidebar",
  ],
  // "Parts" keeps the shortcut of the sidebar, which listens on the window. A card on the overview
  // must not take that key from the browser.
  cardExample: "IconBar",
  examples: [
    {
      file: "Parts",
      title: "Parts",
      text: "`SidebarProvider` holds the state, `Sidebar` is the menu, and `SidebarInset` is the page beside it. The examples are in a small box, so they set a height and `render={<div />}`. In an app, do not set these two. The sidebar is then as high as the screen, and the inset is the `<main>`.",
    },
    {
      file: "IconBar",
      title: "Bar of icons",
      text: 'With `collapsible="icon"`, the sidebar closes to a narrow bar. Each item then shows its label in a tooltip, so give each item an `icon`. `header` and `footer` stay in place while the items scroll.',
    },
    {
      file: "InnerItems",
      title: "Inner items and actions",
      text: "A `SidebarItem` with children shows and hides them. `badge` is a short text at the end, and `action` is a control of its own. With `href`, the item is a link. For the link of a router, use `render`.",
    },
    {
      file: "Variants",
      title: "Variants",
      text: "`floating` shows the sidebar as a card, and `inset` shows the page beside it as a card. On a phone, the drawer looks the same for each variant.",
    },
    {
      file: "Controlled",
      title: "Controlled, on the right",
      text: "With `open` and `onChange`, the app keeps the state, for example to store it. On a phone, the drawer keeps its own state, so `open` does not change it. On a right-to-left page, `left` and `right` change places.",
    },
    {
      file: "OwnButton",
      title: "Your own button",
      text: "`useSidebar` reads and changes the state from any part inside the provider. The first example also reacts to Ctrl+B or Cmd+B. `shortcut` sets another letter, and `null` disables the keys, as in the other examples.",
    },
  ],
} satisfies ComponentDoc;
