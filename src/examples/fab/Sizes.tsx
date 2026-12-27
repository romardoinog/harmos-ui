import { Fab } from "@romardoinog/harmos-ui";

import { Plus } from "lucide-react";

export default function Sizes() {
  return (
    <>
      <Fab size="small" aria-label="Add, small">
        <Plus />
      </Fab>
      <Fab size="medium" aria-label="Add, medium">
        <Plus />
      </Fab>
      <Fab size="large" aria-label="Add, large">
        <Plus />
      </Fab>
    </>
  );
}
