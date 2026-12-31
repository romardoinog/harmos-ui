import { useState } from "react";
import { Button, Paper, TextareaAutosize } from "@romardoinog/harmos-ui";

export default function CommentBox() {
  const [comment, setComment] = useState("");
  return (
    <Paper className="flex w-full max-w-sm flex-col gap-3 p-4">
      <TextareaAutosize
        aria-label="Comment"
        placeholder="Write a comment"
        minRows={2}
        maxRows={5}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        className="w-full bg-transparent"
      />
      <Button
        variant="contained"
        size="small"
        className="self-end"
        disabled={comment.trim() === ""}
        // A press can turn this button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setComment("")}
      >
        Send
      </Button>
    </Paper>
  );
}
