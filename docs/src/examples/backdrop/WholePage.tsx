import { useState } from "react";
import { Backdrop, Button, CircularProgress } from "@romardoinog/harmos-ui";

export default function WholePage() {
  const [isSending, setIsSending] = useState(false);
  const send = () => {
    setIsSending(true);
    setTimeout(() => setIsSending(false), 2000);
  };
  return (
    <>
      <Button variant="contained" onClick={send}>
        Send the order
      </Button>
      <Backdrop open={isSending}>
        <CircularProgress color="inherit" aria-label="Sending the order" />
      </Backdrop>
    </>
  );
}
