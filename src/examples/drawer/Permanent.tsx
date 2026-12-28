import { useState } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from "@romardoinog/harmos-ui";

const PAGES = ["Orders", "Stock", "Team"] as const;

export default function Permanent() {
  const [openPage, setOpenPage] = useState<string>("Orders");
  return (
    <div className="flex h-64 w-full overflow-hidden rounded-3xl border border-line">
      <Drawer
        variant="permanent"
        aria-label="Pages of the shop"
        className="w-28 sm:w-44"
      >
        <List>
          {PAGES.map((page) => (
            <ListItem key={page} disablePadding>
              <ListItemButton
                selected={page === openPage}
                aria-current={page === openPage}
                onClick={() => setOpenPage(page)}
              >
                <ListItemText primary={page} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Drawer>
      <Typography className="min-w-0 flex-1 p-5">{openPage}</Typography>
    </div>
  );
}
