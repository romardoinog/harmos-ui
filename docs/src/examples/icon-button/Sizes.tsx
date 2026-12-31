import { IconButton } from "@romardoinog/harmos-ui";

import { Bell } from "lucide-react";

export default function Sizes() {
  return (
    <>
      <IconButton size="xs" aria-label="Messages, extra small">
        <Bell />
      </IconButton>
      <IconButton size="sm" aria-label="Messages, small">
        <Bell />
      </IconButton>
      <IconButton size="md" aria-label="Messages, medium">
        <Bell />
      </IconButton>
      <IconButton size="lg" aria-label="Messages, large">
        <Bell />
      </IconButton>
    </>
  );
}
