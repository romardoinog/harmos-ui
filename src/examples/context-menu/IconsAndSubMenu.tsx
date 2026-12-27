import {
  Button,
  ContextMenu,
  Divider,
  MenuItem,
  Paper,
  SubMenu,
} from "@romardoinog/harmos-ui";

import { Copy, FolderInput, Pencil, Trash2 } from "lucide-react";

export default function IconsAndSubMenu() {
  return (
    <ContextMenu
      trigger={
        <Paper className="grid min-h-40 w-full select-none place-items-center p-4">
          <Button>Right-click this task</Button>
        </Paper>
      }
    >
      <MenuItem icon={<Pencil />}>Rename</MenuItem>
      <MenuItem icon={<Copy />}>Make a copy</MenuItem>
      <SubMenu icon={<FolderInput />} label="Move to">
        <MenuItem>Today</MenuItem>
        <MenuItem>This week</MenuItem>
        <MenuItem>Later</MenuItem>
      </SubMenu>
      <Divider className="my-1" />
      <MenuItem icon={<Trash2 />} color="error">
        Delete
      </MenuItem>
    </ContextMenu>
  );
}
