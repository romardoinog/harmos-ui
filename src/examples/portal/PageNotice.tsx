import { useState } from "react";
import { Button, Paper, Portal } from "@romardoinog/harmos-ui";

export default function PageNotice() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Show a notice
      </Button>
      {isOpen ? (
        <Portal>
          <Paper className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 p-4">
            This is at the end of the page.
            <Button onClick={() => setIsOpen(false)}>Close</Button>
          </Paper>
        </Portal>
      ) : null}
    </>
  );
}
