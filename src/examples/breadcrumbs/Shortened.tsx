import {
  Breadcrumbs,
  IconButton,
  Link,
  Menu,
  MenuItem,
} from "@romardoinog/harmos-ui";

import { EllipsisVertical } from "lucide-react";

const HIDDEN_FOLDERS = ["Projects", "Garden", "Plans"] as const;

export default function Shortened() {
  return (
    <Breadcrumbs>
      <Link href="#api">Home</Link>
      <Menu
        trigger={
          <IconButton size="small" aria-label="Show the hidden folders">
            <EllipsisVertical />
          </IconButton>
        }
      >
        {HIDDEN_FOLDERS.map((folder) => (
          <MenuItem key={folder} render={<a href="#api">{folder}</a>} />
        ))}
      </Menu>
      <Link href="#api">Spring</Link>
      <span>Flower list</span>
    </Breadcrumbs>
  );
}
