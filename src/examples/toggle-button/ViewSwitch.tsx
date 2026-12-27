import { useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@romardoinog/harmos-ui";

import { LayoutGrid, Rows3 } from "lucide-react";

const BOOKS = ["Emma", "Dracula", "Middlemarch", "Persuasion"] as const;

export default function ViewSwitch() {
  const [view, setView] = useState("grid");
  return (
    <>
      <ToggleButtonGroup
        exclusive
        aria-label="View of the books"
        value={view}
        onChange={(_, value) => {
          if (value != null) setView(value);
        }}
      >
        <ToggleButton value="grid">
          <LayoutGrid />
          Grid
        </ToggleButton>
        <ToggleButton value="list">
          <Rows3 />
          List
        </ToggleButton>
      </ToggleButtonGroup>
      <ul
        className={`grid w-full gap-2 ${view === "grid" ? "grid-cols-2" : ""}`}
      >
        {BOOKS.map((book) => (
          <li
            key={book}
            className="rounded-2xl border border-line bg-panel p-3 text-sm"
          >
            {book}
          </li>
        ))}
      </ul>
    </>
  );
}
