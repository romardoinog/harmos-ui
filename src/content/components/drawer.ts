import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "drawer",
  title: "Drawer",
  group: "Navigation",
  summary:
    "A drawer is a panel at an edge of the screen, for a menu, a filter or a short form. For a question that needs an answer, use `Dialog`.",
  api: ["Drawer", "DrawerClose"],
  examples: [
    {
      file: "Anchors",
      title: "Edges",
      text: "`anchor` sets the edge where the drawer opens. `trigger` is the button that opens it, and `DrawerClose` closes it. A swipe, Escape and a click beside the drawer also close it. On a right-to-left page, `left` and `right` swap their edges.",
    },
    {
      file: "SideMenu",
      title: "Side menu",
      text: "To build the menu of an app, put a `List` in the drawer. A `DrawerClose` around each item closes the drawer after the selection.",
    },
    {
      file: "OwnState",
      title: "Controlled",
      text: "If the app controls when the drawer closes, omit `trigger`. Then set `open` yourself. In this example, the drawer closes after the person sends the form.",
    },
    {
      file: "Filters",
      title: "Filters on a phone",
      text: "A person can easily reach a drawer at the bottom with the thumb. The drawer is never higher than the screen, and long content scrolls.",
    },
    {
      file: "Permanent",
      title: "Permanent",
      text: "`permanent` makes the drawer a part of the page. Use it for a side menu on a wide screen.",
    },
  ],
} satisfies ComponentDoc;
