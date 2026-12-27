import { useState } from "react";
import { Fab, List, ListItem, ListItemText } from "@romardoinog/harmos-ui";

import { Plus } from "lucide-react";

export default function InCorner() {
  const [notes, setNotes] = useState(["Buy milk", "Call Ana"]);
  return (
    <div className="relative w-full max-w-sm rounded-2xl border border-line bg-panel">
      <List className="h-72 overflow-y-auto pb-20">
        {notes.map((note) => (
          <ListItem key={note}>
            <ListItemText primary={note} />
          </ListItem>
        ))}
      </List>
      <Fab
        aria-label="Add a note"
        className="absolute end-4 bottom-4"
        onClick={() => setNotes([...notes, `Note ${notes.length + 1}`])}
      >
        <Plus />
      </Fab>
    </div>
  );
}
