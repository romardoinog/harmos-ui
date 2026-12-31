import { useState } from "react";
import {
  List,
  ListItem,
  ListItemText,
  Pagination,
} from "@romardoinog/harmos-ui";

const PAGE_SIZE = 3;

const BOOKS = [
  { title: "Emma", author: "Jane Austen" },
  { title: "Dracula", author: "Bram Stoker" },
  { title: "Noli Me Tángere", author: "José Rizal" },
  { title: "Jane Eyre", author: "Charlotte Brontë" },
  { title: "Middlemarch", author: "George Eliot" },
  { title: "Moby-Dick", author: "Herman Melville" },
  { title: "Little Women", author: "Louisa May Alcott" },
] as const;

export default function BookList() {
  const [page, setPage] = useState(1);
  const books = BOOKS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <List className="min-h-48">
        {books.map(({ title, author }) => (
          <ListItem key={title} divider>
            <ListItemText primary={title} secondary={author} />
          </ListItem>
        ))}
      </List>
      <Pagination
        aria-label="Pages of the book list"
        page={page}
        count={Math.ceil(BOOKS.length / PAGE_SIZE)}
        onChange={setPage}
      />
    </div>
  );
}
