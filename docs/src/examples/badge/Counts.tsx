import { Badge, IconButton } from "@romardoinog/harmos-ui";

import { Bell, ListTodo, Mail } from "lucide-react";

export default function Counts() {
  return (
    <>
      <Badge badgeContent={4}>
        <IconButton aria-label="Messages, 4 new">
          <Mail />
        </IconButton>
      </Badge>
      <Badge badgeContent={12} color="error">
        <IconButton aria-label="Alerts, 12 new">
          <Bell />
        </IconButton>
      </Badge>
      <Badge badgeContent="New" color="success">
        <IconButton aria-label="Tasks, new feature">
          <ListTodo />
        </IconButton>
      </Badge>
    </>
  );
}
