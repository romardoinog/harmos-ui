import { useState } from "react";
import { TextField } from "@romardoinog/harmos-ui";

const MAX_LENGTH = 200;

export default function Multiline() {
  const [message, setMessage] = useState("");
  return (
    <TextField
      multiline
      minRows={3}
      maxRows={8}
      label="Message"
      placeholder="Write a few lines"
      maxLength={MAX_LENGTH}
      value={message}
      onChange={(event) => setMessage(event.target.value)}
      helperText={`${message.length} of ${MAX_LENGTH} characters`}
      className="max-w-md"
    />
  );
}
