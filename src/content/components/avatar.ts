import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "avatar",
  title: "Avatar",
  group: "Data display",
  summary:
    "An avatar shows a person or a team as a small picture, initials or an icon. Use it in lists, comments and menus.",
  api: ["Avatar", "AvatarGroup"],
  examples: [
    {
      file: "Pictures",
      title: "Pictures",
      text: "`src` is the address of the picture. `alt` is the name of the person, for a screen reader.",
    },
    {
      file: "Initials",
      title: "Initials and icons",
      text: "Without a picture, the avatar shows its children. Without children, it shows the icon of a person. `color` works for both.",
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default.",
    },
    {
      file: "Shapes",
      title: "Shapes",
      text: "`variant` sets the shape. Use `rounded` or `square` for a team, a place or a thing.",
    },
    {
      file: "Group",
      title: "Group",
      text: "`AvatarGroup` stacks avatars. `max` limits the number of places, and the last place shows the number of the other avatars.",
    },
    {
      file: "OnlineState",
      title: "Online state",
      text: "To show a state, put a `Badge` around the avatar. Also write the state as text, because a dot has no name.",
    },
  ],
} satisfies ComponentDoc;
