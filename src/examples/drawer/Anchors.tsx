import {
  Button,
  Drawer,
  DrawerClose,
  Typography,
} from "@romardoinog/harmos-ui";

const ANCHORS = ["left", "right", "top", "bottom"] as const;

export default function Anchors() {
  return ANCHORS.map((anchor) => (
    <Drawer
      key={anchor}
      anchor={anchor}
      aria-label={`Drawer from the ${anchor}`}
      trigger={<Button variant="outlined">{anchor}</Button>}
    >
      <div className="flex flex-col items-start gap-4 p-5">
        <Typography>This drawer comes from the {anchor}.</Typography>
        <DrawerClose render={<Button variant="contained" />}>Close</DrawerClose>
      </div>
    </Drawer>
  ));
}
