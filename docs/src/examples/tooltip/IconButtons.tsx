import { IconButton, Tooltip } from "@romardoinog/harmos-ui";

import { Pencil, Share2, Trash2 } from "lucide-react";

export default function IconButtons() {
  return (
    <>
      <Tooltip title="Edit">
        <IconButton>
          <Pencil />
        </IconButton>
      </Tooltip>
      <Tooltip title="Share">
        <IconButton>
          <Share2 />
        </IconButton>
      </Tooltip>
      <Tooltip title="Delete">
        <IconButton color="error">
          <Trash2 />
        </IconButton>
      </Tooltip>
    </>
  );
}
