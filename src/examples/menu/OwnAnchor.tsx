import { useState } from "react";
import {
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  MenuItem,
} from "@romardoinog/harmos-ui";

import { EllipsisVertical } from "lucide-react";

const FILES = ["Letter", "Budget", "Holiday plan"] as const;

export default function OwnAnchor() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <List className="max-w-sm">
        {FILES.map((file) => (
          <ListItem
            key={file}
            divider
            secondaryAction={
              <IconButton
                aria-label={`Actions for ${file}`}
                aria-haspopup="menu"
                onClick={(event) => setAnchor(event.currentTarget)}
              >
                <EllipsisVertical />
              </IconButton>
            }
          >
            <ListItemText primary={file} />
          </ListItem>
        ))}
      </List>
      <Menu
        open={anchor != null}
        onClose={() => setAnchor(null)}
        anchorEl={anchor}
        placement="bottom-end"
      >
        <MenuItem>Rename</MenuItem>
        <MenuItem>Share</MenuItem>
      </Menu>
    </>
  );
}
