import { Menubar, MenubarMenu, MenuItem } from "@romardoinog/harmos-ui";

export default function Disabled() {
  return (
    <>
      <Menubar aria-label="One blocked menu">
        <MenubarMenu label="File">
          <MenuItem>Open</MenuItem>
        </MenubarMenu>
        <MenubarMenu label="Edit" disabled>
          <MenuItem>Undo</MenuItem>
        </MenubarMenu>
      </Menubar>
      <Menubar aria-label="Blocked bar" disabled>
        <MenubarMenu label="File">
          <MenuItem>Open</MenuItem>
        </MenubarMenu>
        <MenubarMenu label="Edit">
          <MenuItem>Undo</MenuItem>
        </MenubarMenu>
      </Menubar>
    </>
  );
}
