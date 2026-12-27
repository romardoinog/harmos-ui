import { useState } from "react";
import {
  Badge,
  BottomNavigation,
  BottomNavigationAction,
} from "@romardoinog/harmos-ui";

import { Calendar, ListTodo, Mail } from "lucide-react";

export default function WithBadge() {
  const [screen, setScreen] = useState("tasks");
  return (
    <BottomNavigation
      aria-label="Work"
      position="static"
      color="success"
      value={screen}
      onChange={setScreen}
      className="w-full max-w-sm"
    >
      <BottomNavigationAction value="tasks" label="Tasks" icon={<ListTodo />} />
      <BottomNavigationAction
        value="calendar"
        label="Calendar"
        icon={<Calendar />}
      />
      <BottomNavigationAction
        value="messages"
        label="Messages"
        icon={
          <Badge badgeContent={4} color="error">
            <Mail />
          </Badge>
        }
      />
    </BottomNavigation>
  );
}
