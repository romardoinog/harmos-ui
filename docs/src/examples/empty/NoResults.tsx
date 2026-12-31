import { useRef, useState } from "react";
import {
  Button,
  Empty,
  List,
  ListItem,
  ListItemText,
  Paper,
  TextField,
} from "@romardoinog/harmos-ui";

const BOOKS = ["Emma", "Dracula", "Jane Eyre", "Noli Me Tángere"] as const;

export default function NoResults() {
  const [text, setText] = useState("Atlas");
  const searchRef = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    setText("");
    searchRef.current?.focus();
  };
  const found = BOOKS.filter((book) =>
    book.toLowerCase().includes(text.trim().toLowerCase()),
  );
  return (
    <Paper className="flex w-full max-w-sm flex-col gap-2 p-4">
      <TextField
        ref={searchRef}
        type="search"
        label="Search the books"
        fullWidth
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {found.length === 0 ? (
        <Empty
          title={`No book matches “${text}”`}
          description="Check the spelling, or search for another word."
        >
          <Button onClick={clearSearch}>Clear the search</Button>
        </Empty>
      ) : (
        <List aria-label="Books">
          {found.map((book) => (
            <ListItem key={book}>
              <ListItemText primary={book} />
            </ListItem>
          ))}
        </List>
      )}
    </Paper>
  );
}
