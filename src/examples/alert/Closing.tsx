import { useState } from "react";
import { Alert, Button } from "@romardoinog/harmos-ui";

export default function Closing() {
  const [isOpen, setIsOpen] = useState(true);
  if (!isOpen) {
    return (
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Show the message again
      </Button>
    );
  }
  return (
    <Alert severity="success" onClose={() => setIsOpen(false)}>
      Your profile is up to date.
    </Alert>
  );
}
