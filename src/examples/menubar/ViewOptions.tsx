import {
  Menubar,
  MenubarMenu,
  MenuCheckboxItem,
  MenuItem,
  SubMenu,
} from "@romardoinog/harmos-ui";

export default function ViewOptions() {
  return (
    <Menubar aria-label="Commands of the page">
      <MenubarMenu label="View">
        <MenuCheckboxItem defaultChecked>Ruler</MenuCheckboxItem>
        <MenuCheckboxItem>Grid lines</MenuCheckboxItem>
      </MenubarMenu>
      <MenubarMenu label="Insert">
        <MenuItem>Picture</MenuItem>
        <SubMenu label="Table">
          <MenuItem>2 columns</MenuItem>
          <MenuItem>3 columns</MenuItem>
        </SubMenu>
      </MenubarMenu>
    </Menubar>
  );
}
