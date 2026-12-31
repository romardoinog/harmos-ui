import { Fab } from "@romardoinog/harmos-ui";

import { Pencil, Plus } from "lucide-react";

export default function Variants() {
  return (
    <>
      <Fab aria-label="Add a task">
        <Plus />
      </Fab>
      <Fab variant="extended">
        <Pencil />
        Write a note
      </Fab>
      <Fab aria-label="Add a person" disabled>
        <Plus />
      </Fab>
    </>
  );
}
