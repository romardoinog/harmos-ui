import { IconButton, Tooltip } from "@romardoinog/harmos-ui";

import { Download, Link, Printer } from "lucide-react";

export default function WithTooltip() {
  return (
    <>
      <Tooltip title="Copy the link">
        <IconButton aria-label="Copy the link">
          <Link />
        </IconButton>
      </Tooltip>
      <Tooltip title="Download">
        <IconButton aria-label="Download">
          <Download />
        </IconButton>
      </Tooltip>
      <Tooltip title="Print">
        <IconButton aria-label="Print">
          <Printer />
        </IconButton>
      </Tooltip>
    </>
  );
}
