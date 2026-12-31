import { useRef, useState } from "react";
import { Autocomplete, type SelectOption } from "@romardoinog/harmos-ui";

const BOOKS: ReadonlyArray<SelectOption<string>> = [
  { value: "1", label: "Dracula" },
  { value: "2", label: "Emma" },
  { value: "3", label: "Frankenstein" },
  { value: "4", label: "Middlemarch" },
  { value: "5", label: "Noli Me Tángere" },
];

/** Stands for the request to your server. */
function findBooks(text: string) {
  return BOOKS.filter((book) =>
    book.label.toLowerCase().includes(text.toLowerCase()),
  );
}

export default function ServerOptions() {
  const [books, setBooks] = useState<typeof BOOKS>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [typed, setTyped] = useState("");
  const timer = useRef<number | undefined>(undefined);

  const search = (text: string) => {
    window.clearTimeout(timer.current);
    setTyped(text);
    if (text.trim() === "") {
      setBooks([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    timer.current = window.setTimeout(() => {
      setBooks(findBooks(text));
      setIsLoading(false);
    }, 800);
  };

  return (
    <Autocomplete
      label="Book"
      placeholder="Type a part of the title"
      options={books}
      disableFilter
      loading={isLoading}
      loadingText="Searching…"
      noOptionsText={
        typed.trim() === ""
          ? "Type a part of the title"
          : "No book has this title"
      }
      onInputChange={(_, text) => search(text)}
      className="max-w-sm"
    />
  );
}
