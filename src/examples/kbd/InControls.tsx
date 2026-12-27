import { Button, Kbd, TextField } from "@romardoinog/harmos-ui";

import { Search } from "lucide-react";

export default function InControls() {
  return (
    <>
      <TextField
        type="search"
        aria-label="Search the tasks"
        placeholder="Search"
        startAdornment={<Search className="text-muted" />}
        endAdornment={<Kbd>/</Kbd>}
        className="max-w-60"
      />
      <Button variant="outlined">
        Send <Kbd>Enter</Kbd>
      </Button>
    </>
  );
}
