import { useState } from "react";
import { Button, Popover, TextField, Typography } from "@romardoinog/harmos-ui";

export default function ShortForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("Garden plan");
  const [draft, setDraft] = useState(title);
  return (
    <>
      <Typography>{title}</Typography>
      <Popover
        aria-label="Rename the plan"
        trigger={<Button variant="outlined">Rename</Button>}
        open={isOpen}
        onOpen={() => {
          setDraft(title);
          setIsOpen(true);
        }}
        onClose={() => setIsOpen(false)}
        className="w-72"
      >
        <form
          className="flex flex-col items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTitle(draft);
            setIsOpen(false);
          }}
        >
          <TextField
            label="New name"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" variant="contained" disabled={draft === ""}>
            Save
          </Button>
        </form>
      </Popover>
    </>
  );
}
