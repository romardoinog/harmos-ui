import { Badge, IconButton } from "@romardoinog/harmos-ui";

import { Mail } from "lucide-react";

export default function Limits() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Badge badgeContent={120}>
        <IconButton aria-label="Messages, 120 new">
          <Mail />
        </IconButton>
      </Badge>
      <Badge badgeContent={1200} max={999}>
        <IconButton aria-label="Messages, 1200 new">
          <Mail />
        </IconButton>
      </Badge>
      <Badge badgeContent={0}>
        <IconButton aria-label="Messages">
          <Mail />
        </IconButton>
      </Badge>
      <Badge badgeContent={0} showZero>
        <IconButton aria-label="Messages, none new">
          <Mail />
        </IconButton>
      </Badge>
    </div>
  );
}
