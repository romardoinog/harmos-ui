import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
} from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

export default function Links() {
  return (
    <Paper className="w-full max-w-xs">
      <List aria-label="Pages">
        <ListItem disablePadding>
          <ListItemButton render={<Link to="/" />}>
            <ListItemText primary="Start page" />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton
            render={<a href="https://github.com/romardoinog/harmos-ui" />}
          >
            <ListItemText primary="GitHub" secondary="Opens another site" />
          </ListItemButton>
        </ListItem>
      </List>
    </Paper>
  );
}
