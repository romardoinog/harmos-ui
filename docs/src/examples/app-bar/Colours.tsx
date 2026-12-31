import {
  AppBar,
  IconButton,
  Toolbar,
  Typography,
} from "@romardoinog/harmos-ui";

import { Search } from "lucide-react";

const COLOURS = ["default", "primary", "secondary", "success"] as const;

export default function Colours() {
  return (
    <div className="w-full space-y-4">
      {COLOURS.map((colour) => (
        <AppBar key={colour} position="static" color={colour}>
          <Toolbar>
            <Typography variant="h6" noWrap render={<p />}>
              {colour}
            </Typography>
            <IconButton
              color="inherit"
              edge="end"
              aria-label="Search"
              className="ms-auto"
            >
              <Search />
            </IconButton>
          </Toolbar>
        </AppBar>
      ))}
    </div>
  );
}
