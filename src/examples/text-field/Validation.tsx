import { useState } from "react";
import { TextField } from "@romardoinog/harmos-ui";

const EMAIL = /^\S+@\S+\.\S+$/;

export default function Validation() {
  const [email, setEmail] = useState("ana@");
  const [hasLeft, setHasLeft] = useState(true);
  const isWrong = hasLeft && !EMAIL.test(email);

  let helperText = "We send the receipt to this address.";
  if (isWrong) helperText = "Enter a full address, like ana@example.com.";

  return (
    <TextField
      type="email"
      label="Email"
      value={email}
      onChange={(event) => setEmail(event.target.value)}
      onBlur={() => setHasLeft(true)}
      error={isWrong}
      helperText={helperText}
      className="max-w-sm"
    />
  );
}
