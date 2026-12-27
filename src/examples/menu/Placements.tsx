import { Button, Menu, MenuItem } from "@romardoinog/harmos-ui";

const PLACEMENTS = [
  "bottom-start",
  "bottom-end",
  "top-start",
  "right-start",
] as const;

export default function Placements() {
  return PLACEMENTS.map((placement) => (
    <Menu
      key={placement}
      placement={placement}
      trigger={<Button variant="outlined">{placement}</Button>}
    >
      <MenuItem>First action</MenuItem>
      <MenuItem>Second action</MenuItem>
    </Menu>
  ));
}
