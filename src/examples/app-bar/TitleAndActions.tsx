import {
  AppBar,
  Button,
  IconButton,
  Toolbar,
  Typography,
} from "@romardoinog/harmos-ui";

import { Menu } from "lucide-react";

export default function TitleAndActions() {
  return (
    <div className="w-full">
      <AppBar position="static">
        <Toolbar>
          <IconButton edge="start" aria-label="Open the menu">
            <Menu />
          </IconButton>
          <Typography variant="h6" noWrap render={<p />}>
            Library
          </Typography>
          <Button className="ms-auto">Sign in</Button>
        </Toolbar>
      </AppBar>
    </div>
  );
}
