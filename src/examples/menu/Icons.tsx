import { Divider, IconButton, Menu, MenuItem } from "@romardoinog/harmos-ui";

import { Copy, EllipsisVertical, Pencil, Trash2 } from "lucide-react";

export default function Icons() {
  return (
    <Menu
      trigger={
        <IconButton aria-label="Actions for this file">
          <EllipsisVertical />
        </IconButton>
      }
    >
      <MenuItem icon={<Pencil />}>Rename</MenuItem>
      <MenuItem icon={<Copy />}>Make a copy</MenuItem>
      <Divider className="my-1" />
      <MenuItem icon={<Trash2 />} color="error">
        Delete
      </MenuItem>
    </Menu>
  );
}
