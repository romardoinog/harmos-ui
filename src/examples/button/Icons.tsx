import { Button } from "@romardoinog/harmos-ui";

import { ArrowRight, Trash2 } from "lucide-react";

export default function Icons() {
  return (
    <>
      <Button variant="contained" endIcon={<ArrowRight />}>
        Continue
      </Button>
      <Button variant="outlined" color="error" startIcon={<Trash2 />}>
        Delete
      </Button>
    </>
  );
}
