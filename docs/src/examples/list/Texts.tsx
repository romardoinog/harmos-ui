import { List, ListItem, ListItemText, Paper } from "@romardoinog/harmos-ui";

export default function Texts() {
  return (
    <Paper className="w-full max-w-sm">
      <List aria-label="Books">
        <ListItem divider>
          <ListItemText primary="Emma" secondary="Jane Austen, 1815" />
        </ListItem>
        <ListItem divider>
          <ListItemText primary="Dracula" secondary="Bram Stoker, 1897" />
        </ListItem>
        <ListItem>
          <ListItemText primary="A book without a known author" />
        </ListItem>
      </List>
    </Paper>
  );
}
