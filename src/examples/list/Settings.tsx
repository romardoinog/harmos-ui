import {
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Switch,
} from "@romardoinog/harmos-ui";

import { Bell, Moon } from "lucide-react";

export default function Settings() {
  return (
    <Paper className="w-full max-w-sm">
      <List aria-label="Settings">
        <ListItem
          divider
          secondaryAction={<Switch defaultChecked aria-label="Alerts" />}
        >
          <ListItemIcon>
            <Bell />
          </ListItemIcon>
          <ListItemText primary="Alerts" secondary="For new messages" />
        </ListItem>
        <ListItem secondaryAction={<Switch aria-label="Quiet hours" />}>
          <ListItemIcon>
            <Moon />
          </ListItemIcon>
          <ListItemText primary="Quiet hours" secondary="From 22:00 to 7:00" />
        </ListItem>
      </List>
    </Paper>
  );
}
