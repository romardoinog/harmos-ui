import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "message",
  title: "Message",
  group: "Chat",
  summary:
    "A message is one row of a chat: an avatar, a name, the content and the time. It only sets the position of these parts. The box around the text is a `Bubble`, and the scroll area is a `MessageScroller`.",
  api: ["Message", "MessageGroup"],
  examples: [
    {
      file: "Sides",
      title: "Two sides",
      text: '`align="end"` puts a message on the other side. Use it for the messages of the person who uses the app. A `Bubble` inside uses the side of its message.',
    },
    {
      file: "HeaderAndFooter",
      title: "Name and time",
      text: "`header` shows above the content, and `footer` shows below it. The avatar stays beside the content.",
    },
    {
      file: "SamePerson",
      title: "Messages of one person",
      text: "In a `MessageGroup`, only the last message shows its avatar. Give the avatar to each message, because the other messages keep an empty space of the same width.",
    },
    {
      file: "WithFile",
      title: "Text and files",
      text: "A message accepts any content. Here, an `Attachment` shows below the text.",
    },
    {
      file: "AnswerActions",
      title: "Actions",
      text: 'The footer also accepts buttons, for example below the answer of an assistant. The `Bubble` with `variant="text"` has no box, so a long answer looks like a page.',
    },
  ],
} satisfies ComponentDoc;
