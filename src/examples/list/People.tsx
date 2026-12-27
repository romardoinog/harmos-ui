import {
  Avatar,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Paper,
} from "@romardoinog/harmos-ui";

import { Mail } from "lucide-react";

const PEOPLE = [
  { name: "Ana Cruz", role: "Editor", picture: "/images/hill.svg" },
  { name: "Ben Reyes", role: "Writer", picture: "/images/sea.svg" },
  { name: "Carla Santos", role: "Designer", picture: "/images/moon.svg" },
] as const;

export default function People() {
  return (
    <Paper className="w-full max-w-sm">
      <List aria-label="Members">
        {PEOPLE.map(({ name, role, picture }) => (
          <ListItem
            key={name}
            secondaryAction={
              <IconButton edge="end" aria-label={`Write to ${name}`}>
                <Mail />
              </IconButton>
            }
          >
            <ListItemAvatar>
              <Avatar src={picture} alt="" />
            </ListItemAvatar>
            <ListItemText primary={name} secondary={role} />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
