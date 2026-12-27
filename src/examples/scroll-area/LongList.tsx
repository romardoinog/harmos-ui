import {
  List,
  ListItem,
  ListItemText,
  ScrollArea,
} from "@romardoinog/harmos-ui";

const ROOMS: ReadonlyArray<string> = Array.from(
  { length: 24 },
  (_, index) => `Room ${index + 1}`,
);

export default function LongList() {
  return (
    <ScrollArea className="h-64 max-w-xs rounded-2xl border border-line bg-card">
      <List aria-label="Rooms">
        {ROOMS.map((room) => (
          <ListItem key={room}>
            <ListItemText primary={room} />
          </ListItem>
        ))}
      </List>
    </ScrollArea>
  );
}
