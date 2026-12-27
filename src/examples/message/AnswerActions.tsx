import { Avatar, Bubble, IconButton, Message } from "@romardoinog/harmos-ui";

import { Bot, Copy, RefreshCw, ThumbsUp } from "lucide-react";

export default function AnswerActions() {
  return (
    <Message
      className="max-w-lg"
      avatar={
        <Avatar size="small" color="primary" alt="Assistant">
          <Bot size={16} />
        </Avatar>
      }
      footer={
        <div className="flex gap-1">
          <IconButton size="small" aria-label="Copy the answer">
            <Copy />
          </IconButton>
          <IconButton size="small" aria-label="Write a new answer">
            <RefreshCw />
          </IconButton>
          <IconButton size="small" aria-label="Mark as helpful">
            <ThumbsUp />
          </IconButton>
        </div>
      }
    >
      <Bubble variant="text">
        Water the plants early in the morning. The soil is cool then, so more
        water reaches the roots.
      </Bubble>
    </Message>
  );
}
