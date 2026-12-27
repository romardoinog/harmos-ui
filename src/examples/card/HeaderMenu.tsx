import {
  Avatar,
  Card,
  CardContent,
  CardHeader,
  IconButton,
  Menu,
  MenuItem,
} from "@romardoinog/harmos-ui";

import { EllipsisVertical } from "lucide-react";

export default function HeaderMenu() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader
        avatar={<Avatar color="primary">BR</Avatar>}
        title="Ben Reyes"
        subheader="2 hours ago"
        action={
          <Menu
            placement="bottom-end"
            trigger={
              <IconButton edge="end" aria-label="Actions for this comment">
                <EllipsisVertical />
              </IconButton>
            }
          >
            <MenuItem>Copy the text</MenuItem>
            <MenuItem>Hide</MenuItem>
          </Menu>
        }
      />
      <CardContent className="text-sm">
        The second chapter is much clearer now. Thank you!
      </CardContent>
    </Card>
  );
}
