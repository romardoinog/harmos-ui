import { Fab } from "@romardoinog/harmos-ui";

import { Check, Heart, Plus, Trash2 } from "lucide-react";

export default function Colours() {
  return (
    <>
      <Fab aria-label="Add">
        <Plus />
      </Fab>
      <Fab color="secondary" aria-label="Add to favourites">
        <Heart />
      </Fab>
      <Fab color="success" aria-label="Mark as done">
        <Check />
      </Fab>
      <Fab color="error" aria-label="Delete">
        <Trash2 />
      </Fab>
    </>
  );
}
