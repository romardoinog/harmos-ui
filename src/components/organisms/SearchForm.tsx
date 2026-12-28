import {
  type KeyboardEvent,
  memo,
  type RefObject,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  TextField,
} from "@romardoinog/harmos-ui";
import { Link, useNavigate } from "@tanstack/react-router";

import { type SearchResult } from "../../types/page.types";
import { getPageLink } from "../../utils/getPageLink";
import { searchPages } from "../../utils/searchPages";

import { Search } from "lucide-react";

/** The number of results before a person asks for the rest. */
const FIRST_RESULTS = 8;

/** Returns the id of the element of one result. The field names the active result with it. */
function getOptionId(listId: string, result: SearchResult): string {
  return `${listId}-${result.kind}/${result.slug}#${result.hash ?? ""}`;
}

interface SearchOptionProps {
  id: string;
  result: SearchResult;
  isActive: boolean;
  onClick: () => void;
}

// Up and Down change only `isActive` of two options, so `memo` keeps the other options as they are.
const SearchOption = memo(function SearchOption(props: SearchOptionProps) {
  const { id, result, isActive, onClick } = props;
  const { kind, slug, hash, title, summary } = result;
  return (
    <ListItem role="presentation" disablePadding>
      <ListItemButton
        id={id}
        role="option"
        aria-selected={isActive}
        // The focus stays in the field, and the arrow keys reach each result from there.
        tabIndex={-1}
        selected={isActive}
        onClick={onClick}
        render={<Link {...getPageLink(kind, slug)} hash={hash ?? undefined} />}
      >
        {/* The backticks mark code on the page. One short line reads better without them. */}
        <ListItemText
          primary={title}
          secondary={summary.replaceAll("`", "")}
          classes={{
            // A prop name has no space, so on a phone a long one must break inside the name.
            primary: "wrap-anywhere whitespace-normal",
            secondary: "whitespace-normal",
          }}
        />
      </ListItemButton>
    </ListItem>
  );
});

interface SearchResultsProps {
  listId: string;
  listRef: RefObject<HTMLUListElement | null>;
  results: ReadonlyArray<SearchResult>;
  active: SearchResult;
  onOpen: () => void;
}

const SearchResults = (props: SearchResultsProps) => {
  const { listId, listRef, results, active, onOpen } = props;
  return (
    <List
      ref={listRef}
      id={listId}
      role="listbox"
      aria-label="Results"
      // A browser can put a scroll area into the tab order. The arrow keys scroll this one.
      tabIndex={-1}
      className="min-h-0 overflow-y-auto overscroll-contain px-0"
    >
      {results.map((result) => {
        const id = getOptionId(listId, result);
        const isActive = result === active;
        return (
          <SearchOption
            key={id}
            id={id}
            result={result}
            isActive={isActive}
            onClick={onOpen}
          />
        );
      })}
    </List>
  );
};

/** Keeps the query, the results that are on screen and the active one of them. */
function useSearch(listId: string) {
  const [text, setText] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isShowingAll, setIsShowingAll] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const results = useMemo(() => searchPages(text), [text]);
  const shown = isShowingAll ? results : results.slice(0, FIRST_RESULTS);
  const active = shown[activeIndex] ?? null;

  const changeText = (newText: string) => {
    setText(newText);
    setActiveIndex(0);
    setIsShowingAll(false);
    listRef.current?.scrollTo({ top: 0 });
  };

  const moveActive = (event: KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    // Without this, the arrow keys also move the text cursor to an end of the field.
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    // After the last result comes the first one, and the other way round.
    const index = (activeIndex + step + shown.length) % shown.length;
    const next = shown[index];
    if (next == null) return;
    setActiveIndex(index);
    const option = document.getElementById(getOptionId(listId, next));
    option?.scrollIntoView({ block: "nearest" });
  };

  const showAll = () => {
    setIsShowingAll(true);
    // The button disappears, so the first new result becomes active and the field gets the focus.
    setActiveIndex(FIRST_RESULTS);
    inputRef.current?.focus();
  };

  const total = results.length;
  const refs = { inputRef, listRef };
  return { text, total, shown, active, refs, changeText, moveActive, showAll };
}

/** The search field and its results. Up and Down move the active result, and Enter opens it. */
export default function SearchForm({ onClose }: { onClose: () => void }) {
  const listId = useId();
  const search = useSearch(listId);
  const { text, total, shown, active, refs } = search;
  const navigate = useNavigate();
  return (
    <form
      className="flex min-h-0 flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (active == null) return;
        const { kind, slug, hash } = active;
        navigate({ ...getPageLink(kind, slug), hash: hash ?? "" });
        onClose();
      }}
    >
      <TextField
        ref={refs.inputRef}
        role="combobox"
        aria-label="Search the documentation"
        aria-autocomplete="list"
        aria-expanded={active != null}
        aria-controls={active == null ? undefined : listId}
        aria-activedescendant={
          active == null ? undefined : getOptionId(listId, active)
        }
        placeholder="Button, theme, sortModel…"
        autoComplete="off"
        autoFocus
        startAdornment={<Search />}
        value={text}
        onChange={(event) => search.changeText(event.target.value)}
        onKeyDown={search.moveActive}
        className="shrink-0"
      />
      {active == null ? (
        <p className="p-4 text-sm text-muted">No page matches “{text}”.</p>
      ) : (
        <SearchResults
          listId={listId}
          listRef={refs.listRef}
          results={shown}
          active={active}
          onOpen={onClose}
        />
      )}
      {shown.length < total ? (
        <Button color="secondary" size="small" onClick={search.showAll}>
          Show all {total} results
        </Button>
      ) : null}
    </form>
  );
}
