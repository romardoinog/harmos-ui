import { Button, Menu, MenuItem, SubMenu } from "@romardoinog/harmos-ui";

export default function Nested() {
  return (
    <Menu trigger={<Button variant="outlined">Task</Button>}>
      <MenuItem>Open</MenuItem>
      <SubMenu label="Move to">
        <MenuItem>Today</MenuItem>
        <MenuItem>This week</MenuItem>
        <MenuItem>Later</MenuItem>
      </SubMenu>
      <SubMenu label="Give to">
        <MenuItem>Ana</MenuItem>
        <MenuItem>Ben</MenuItem>
      </SubMenu>
    </Menu>
  );
}
