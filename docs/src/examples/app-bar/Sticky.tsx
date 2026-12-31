import {
  AppBar,
  List,
  ListItem,
  ListItemText,
  Toolbar,
  Typography,
} from "@romardoinog/harmos-ui";

const CHAPTERS = Array.from({ length: 12 }, (_, index) => index + 1);

export default function Sticky() {
  return (
    <div className="relative isolate h-72 w-full overflow-y-auto rounded-2xl border border-line">
      <AppBar position="sticky">
        <Toolbar>
          <Typography variant="h6" noWrap render={<p />}>
            Chapters
          </Typography>
        </Toolbar>
      </AppBar>
      <List>
        {CHAPTERS.map((chapter) => (
          <ListItem key={chapter}>
            <ListItemText primary={`Chapter ${chapter}`} />
          </ListItem>
        ))}
      </List>
    </div>
  );
}
