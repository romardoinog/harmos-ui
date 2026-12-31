import { Fragment } from "react";
import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Paper,
} from "@romardoinog/harmos-ui";

const DAYS = [
  { day: "Today", tasks: ["Read the report", "Call the printer"] },
  { day: "Tomorrow", tasks: ["Order paper", "Plan the week"] },
] as const;

export default function Groups() {
  return (
    <Paper className="w-full max-w-xs">
      <List aria-label="Tasks">
        {DAYS.map(({ day, tasks }) => (
          <Fragment key={day}>
            <ListSubheader>{day}</ListSubheader>
            {tasks.map((task) => (
              <ListItem key={task} disablePadding>
                <ListItemButton dense>
                  <ListItemText primary={task} />
                </ListItemButton>
              </ListItem>
            ))}
          </Fragment>
        ))}
      </List>
    </Paper>
  );
}
