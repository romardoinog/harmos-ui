import { useState } from "react";
import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
} from "@romardoinog/harmos-ui";

import { FileText, Inbox, Send } from "lucide-react";

const FOLDERS = [
  { name: "Inbox", Icon: Inbox },
  { name: "Sent", Icon: Send },
  { name: "Drafts", Icon: FileText },
] as const;

export default function Selected() {
  const [chosen, setChosen] = useState<string>("Inbox");
  return (
    <Paper className="w-full max-w-xs">
      <List aria-label="Folders">
        {FOLDERS.map(({ name, Icon }) => (
          <ListItem key={name} disablePadding>
            <ListItemButton
              selected={name === chosen}
              aria-current={name === chosen}
              onClick={() => setChosen(name)}
            >
              <ListItemIcon>
                <Icon />
              </ListItemIcon>
              <ListItemText primary={name} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
