import { Badge } from "@romardoinog/harmos-ui";

import { Bell, Mail } from "lucide-react";

export default function Dot() {
  return (
    <>
      <Badge variant="dot">
        <Mail role="img" aria-label="New messages" />
      </Badge>
      <Badge variant="dot" color="error">
        <Bell role="img" aria-label="New alerts" />
      </Badge>
      <Badge variant="dot" color="success">
        <span className="font-medium">Updates</span>
      </Badge>
    </>
  );
}
