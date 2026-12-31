import {
  Divider,
  Menubar,
  MenubarMenu,
  MenuItem,
} from "@romardoinog/harmos-ui";

export default function Editor() {
  return (
    <Menubar aria-label="Commands of the editor">
      <MenubarMenu label="File">
        <MenuItem>New</MenuItem>
        <MenuItem>Open</MenuItem>
        <Divider className="my-1" />
        <MenuItem>Print</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="Edit">
        <MenuItem>
          Undo <kbd className="ms-auto ps-6 text-xs text-muted">Ctrl Z</kbd>
        </MenuItem>
        <MenuItem>
          Copy <kbd className="ms-auto ps-6 text-xs text-muted">Ctrl C</kbd>
        </MenuItem>
      </MenubarMenu>
      <MenubarMenu label="Help">
        <MenuItem>Read the guide</MenuItem>
      </MenubarMenu>
    </Menubar>
  );
}
