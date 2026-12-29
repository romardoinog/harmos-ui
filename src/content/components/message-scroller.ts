import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "message-scroller",
  title: "MessageScroller",
  aliases: ["Message scroller"],
  group: "Chat",
  summary:
    "The scroll area of a chat starts at the latest message and follows new ones, until the person scrolls up. Give the area a height. Put each message into a `MessageScrollerItem`. For a list that starts at the top, use `ScrollArea`.",
  api: ["MessageScroller", "MessageScrollerItem"],
  examples: [
    {
      file: "NewMessages",
      title: "New messages",
      text: "If you send a message, the view moves to it. If you scroll up first, the view stays. A button then shows. Click it to go back to the end.",
    },
    {
      file: "StreamedAnswer",
      title: "Growing answer",
      text: "The view also follows a message that grows, for example the answer of an assistant. `disableFollow` keeps the view in its place.",
    },
    {
      file: "OlderMessages",
      title: "Older messages",
      text: "When the person scrolls up near the top, `onReachStart` runs. Load the older messages there. The message in view does not move.",
    },
    {
      file: "GoToMessage",
      title: "Go to a message",
      text: "`actionsRef` holds `scrollToMessage` and `scrollToEnd`. The id is the `messageId` of the item.",
    },
  ],
} satisfies ComponentDoc;
