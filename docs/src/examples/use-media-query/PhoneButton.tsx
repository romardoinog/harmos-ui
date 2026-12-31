import { Button, IconButton, useMediaQuery } from "@romardoinog/harmos-ui";

import { Plus } from "lucide-react";

export default function PhoneButton() {
  const isPhone = useMediaQuery("(max-width: 40rem)");
  if (isPhone) {
    return (
      <IconButton aria-label="Add a task">
        <Plus />
      </IconButton>
    );
  }
  return (
    <Button variant="contained" startIcon={<Plus />}>
      Add a task
    </Button>
  );
}
