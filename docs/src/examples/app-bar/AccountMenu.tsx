import {
  AppBar,
  Avatar,
  Badge,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from "@romardoinog/harmos-ui";

import { Bell } from "lucide-react";

export default function AccountMenu() {
  return (
    <div className="w-full">
      <AppBar position="static" color="primary">
        <Toolbar>
          <Typography variant="h6" noWrap render={<p />} className="me-auto">
            Tasks
          </Typography>
          <IconButton color="inherit" aria-label="3 new messages">
            <Badge badgeContent={3} color="error">
              <Bell />
            </Badge>
          </IconButton>
          <Menu
            placement="bottom-end"
            trigger={
              <IconButton color="inherit" edge="end" aria-label="Your account">
                <Avatar size="small">AC</Avatar>
              </IconButton>
            }
          >
            <MenuItem>Profile</MenuItem>
            <MenuItem>Settings</MenuItem>
            <Divider className="my-1" />
            <MenuItem>Sign out</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
    </div>
  );
}
