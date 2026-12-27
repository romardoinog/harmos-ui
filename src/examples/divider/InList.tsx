import {
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Paper,
} from "@romardoinog/harmos-ui";

export default function InList() {
  return (
    <Paper className="w-full max-w-sm">
      <List aria-label="Messages">
        <ListItem>
          <ListItemAvatar>
            <Avatar>AC</Avatar>
          </ListItemAvatar>
          <ListItemText primary="Ana Cruz" secondary="Can we meet at 3?" />
        </ListItem>
        <Divider variant="inset" render={<li />} />
        <ListItem>
          <ListItemAvatar>
            <Avatar>BR</Avatar>
          </ListItemAvatar>
          <ListItemText primary="Ben Reyes" secondary="The report is ready." />
        </ListItem>
      </List>
    </Paper>
  );
}
