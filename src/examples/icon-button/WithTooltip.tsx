import { IconButton, Tooltip } from "@romardoinog/harmos-ui";

import { Download, Link, Printer } from "lucide-react";

export default function WithTooltip() {
  return (
    <>
      <Tooltip title="Copy the link">
        <IconButton>
          <Link />
        </IconButton>
      </Tooltip>
      <Tooltip title="Download">
        <IconButton>
          <Download />
        </IconButton>
      </Tooltip>
      <Tooltip title="Print">
        <IconButton>
          <Printer />
        </IconButton>
      </Tooltip>
    </>
  );
}
