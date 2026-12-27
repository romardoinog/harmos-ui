import { IconButton } from "@romardoinog/harmos-ui";

import { Bell } from "lucide-react";

export default function Sizes() {
  return (
    <>
      <IconButton size="small" aria-label="Messages, small">
        <Bell />
      </IconButton>
      <IconButton size="medium" aria-label="Messages, medium">
        <Bell />
      </IconButton>
      <IconButton size="large" aria-label="Messages, large">
        <Bell />
      </IconButton>
    </>
  );
}
