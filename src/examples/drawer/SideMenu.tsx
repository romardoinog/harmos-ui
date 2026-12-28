import { useState } from "react";
import {
  Button,
  Drawer,
  DrawerClose,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@romardoinog/harmos-ui";

import { Inbox, Menu, Send, Star } from "lucide-react";

const FOLDERS = [
  { name: "Inbox", icon: <Inbox /> },
  { name: "Starred", icon: <Star /> },
  { name: "Sent", icon: <Send /> },
] as const;

export default function SideMenu() {
  const [folder, setFolder] = useState<string>("Inbox");
  return (
    <>
      <Drawer
        aria-label="Folders"
        trigger={
          <Button variant="outlined" startIcon={<Menu />}>
            Folders
          </Button>
        }
      >
        <List>
          {FOLDERS.map(({ name, icon }) => (
            <ListItem key={name} disablePadding>
              <DrawerClose
                onClick={() => setFolder(name)}
                render={
                  <ListItemButton
                    selected={name === folder}
                    aria-current={name === folder}
                  />
                }
              >
                <ListItemIcon>{icon}</ListItemIcon>
                <ListItemText primary={name} />
              </DrawerClose>
            </ListItem>
          ))}
        </List>
      </Drawer>
      <Typography>Open folder: {folder}</Typography>
    </>
  );
}
