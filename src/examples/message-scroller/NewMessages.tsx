import { useState } from "react";
import {
  Bubble,
  IconButton,
  Message,
  MessageScroller,
  MessageScrollerItem,
  TextField,
} from "@romardoinog/harmos-ui";

import { Send } from "lucide-react";

interface ChatMessage {
  id: string;
  text: string;
  align: "start" | "end";
}

const MESSAGES: ReadonlyArray<ChatMessage> = [
  { id: "1", text: "The painters come on Monday.", align: "start" },
  { id: "2", text: "Which room is first?", align: "end" },
  { id: "3", text: "They start with the kitchen.", align: "start" },
  { id: "4", text: "How long do they need?", align: "end" },
  { id: "5", text: "Two days. Please cover the table.", align: "start" },
  { id: "6", text: "Do you have another question?", align: "start" },
];

export default function NewMessages() {
  const [messages, setMessages] = useState(MESSAGES);
  const [draft, setDraft] = useState("");
  const send = () => {
    const text = draft.trim();
    if (text === "") return;
    const id = String(messages.length + 1);
    setMessages([...messages, { id, text, align: "end" }]);
    setDraft("");
  };
  return (
    <div className="flex h-96 w-full max-w-lg flex-col rounded-3xl border border-line bg-card">
      <MessageScroller
        aria-label="Chat about the painters"
        classes={{ viewport: "rounded-t-3xl rounded-b-none" }}
      >
        {messages.map(({ id, text, align }) => (
          <MessageScrollerItem key={id} messageId={id}>
            <Message align={align}>
              <Bubble>{text}</Bubble>
            </Message>
          </MessageScrollerItem>
        ))}
      </MessageScroller>
      <form
        className="flex items-center gap-2 border-t border-line p-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <TextField
          fullWidth
          size="small"
          aria-label="Your message"
          placeholder="Write a message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <IconButton
          type="submit"
          size="small"
          color="primary"
          aria-label="Send"
        >
          <Send />
        </IconButton>
      </form>
    </div>
  );
}
