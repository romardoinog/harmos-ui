import {
  ContextMenu,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Menu,
  MenuItem,
} from "@romardoinog/harmos-ui";

import { EllipsisVertical } from "lucide-react";

const FILES = ["Letter", "Budget", "Holiday plan"] as const;

const ACTIONS = (
  <>
    <MenuItem>Open</MenuItem>
    <MenuItem>Rename</MenuItem>
    <MenuItem color="error">Delete</MenuItem>
  </>
);

export default function ListOfFiles() {
  return (
    <List aria-label="Files" className="max-w-sm">
      {FILES.map((file) => (
        <ContextMenu
          key={file}
          trigger={
            <ListItem
              divider
              className="select-none"
              secondaryAction={
                <Menu
                  placement="bottom-end"
                  trigger={
                    <IconButton aria-label={`Actions for ${file}`}>
                      <EllipsisVertical />
                    </IconButton>
                  }
                >
                  {ACTIONS}
                </Menu>
              }
            >
              <ListItemText primary={file} />
            </ListItem>
          }
        >
          {ACTIONS}
        </ContextMenu>
      ))}
    </List>
  );
}
