import { Button } from "@romardoinog/harmos-ui";

import { Plus } from "lucide-react";

export default function CustomVariant() {
  return (
    <>
      <Button variant="dashed" startIcon={<Plus />}>
        Add a member
      </Button>
      <Button variant="dashed" color="error">
        Remove all
      </Button>
    </>
  );
}
