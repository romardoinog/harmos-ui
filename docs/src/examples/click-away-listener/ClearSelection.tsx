import { useState } from "react";
import {
  ClickAwayListener,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";

const BOOKS = ["Emma", "Dracula", "Noli Me Tángere"] as const;

export default function ClearSelection() {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <ClickAwayListener onClickAway={() => setChosen(null)}>
      <List aria-label="Books" className="max-w-xs">
        {BOOKS.map((book) => (
          <ListItem key={book} disablePadding>
            <ListItemButton
              selected={book === chosen}
              aria-pressed={book === chosen}
              onClick={() => setChosen(book)}
            >
              <ListItemText primary={book} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </ClickAwayListener>
  );
}
