import { useState } from "react";
import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  TextField,
} from "@romardoinog/harmos-ui";
import { Link, useNavigate } from "@tanstack/react-router";

import { getPageLink } from "../../utils/getPageLink";
import { searchPages } from "../../utils/searchPages";

import { Search } from "lucide-react";

/** The search field and its results. Enter opens the first result. */
export default function SearchForm({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState("");
  const navigate = useNavigate();
  const results = searchPages(text);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const [first] = results;
        if (first == null) return;
        navigate({
          ...getPageLink(first.kind, first.slug),
          hash: first.hash ?? "",
        });
        onClose();
      }}
    >
      <TextField
        aria-label="Search the documentation"
        placeholder="Button, theme, sortModel…"
        autoFocus
        startAdornment={<Search />}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {results.length === 0 ? (
        <p className="p-4 text-sm text-muted">No page matches “{text}”.</p>
      ) : (
        <List className="px-0">
          {results.map(({ kind, slug, hash, title, summary }) => (
            <ListItem key={`${kind}/${slug}#${hash ?? ""}`} disablePadding>
              <ListItemButton
                onClick={onClose}
                render={
                  <Link {...getPageLink(kind, slug)} hash={hash ?? undefined} />
                }
              >
                {/* The backticks mark code on the page. One short line reads better without them. */}
                <ListItemText
                  primary={title}
                  secondary={summary.replaceAll("`", "")}
                  classes={{ secondary: "whitespace-normal" }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}
    </form>
  );
}
