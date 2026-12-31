import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Kbd,
  Skeleton,
} from "@romardoinog/harmos-ui";

import { HEADER_BUTTON } from "../../constants/headerButton";
import LoadBoundary from "../molecules/LoadBoundary";

import { Search } from "lucide-react";

// The form builds the index of every page, so it loads when the dialog opens for the first time.
const SearchForm = lazy(() => import("./SearchForm"));

/** On a Mac, the shortcut is ⌘K. On another computer, it is Ctrl K. */
function getIsMac(): boolean {
  return /Mac|iPhone|iPad/.test(navigator.userAgent);
}

/** The build renders each page without a browser, so the HTML file holds the Ctrl K label. */
function getIsMacInBuild(): boolean {
  return false;
}

/** The kind of computer never changes, so there is nothing to listen to. */
function subscribeToNothing() {
  return () => {};
}

function isShortcut(event: KeyboardEvent): boolean {
  // With Shift or Alt, ⌘K and Ctrl K belong to the browser. Firefox opens its console with them.
  // Caps Lock turns the key into a capital letter.
  const isK = event.key === "k" || event.key === "K";
  if (isK && !event.shiftKey && !event.altKey) {
    return getIsMac() ? event.metaKey : event.ctrlKey;
  }
  // With Ctrl, ⌘ or Alt, `/` belongs to the browser too. Some keyboards need Shift to type it.
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const isTyping =
    event.target instanceof HTMLElement &&
    event.target.closest("input, textarea, [contenteditable]") != null;
  return event.key === "/" && !isTyping;
}

const SearchButton = ({ onClick }: { onClick: () => void }) => {
  // React reads the browser after it has taken over the HTML of the build, so both start equal.
  const isMac = useSyncExternalStore(
    subscribeToNothing,
    getIsMac,
    getIsMacInBuild,
  );
  return (
    <Button
      aria-keyshortcuts={isMac ? "Meta+K /" : "Control+K /"}
      variant="outlined"
      color="secondary"
      size="small"
      startIcon={<Search />}
      onClick={onClick}
      // On a phone it is a square like the buttons beside it. On a wider screen, the space after
      // the tag is the same as above and below it.
      className={`${HEADER_BUTTON} max-sm:w-8 max-sm:px-0 max-sm:pointer-coarse:w-9 sm:pointer-fine:pe-[calc(0.25rem-var(--default-border-width))]`}
    >
      {/* A phone shows only the icon, which has no name. `sr-only` hides the word from the eye and
          keeps it in the name of the button. The space keeps the word and the key apart there. */}
      <span className="max-sm:sr-only">Search</span>{" "}
      {/* A phone has no keyboard, so `hidden` takes the key off its screen and out of the name. */}
      <Kbd className="hidden rounded-[calc(var(--radius-xl)-0.25rem*var(--corner-scale,1))] sm:inline-flex">
        {isMac ? "⌘K" : "Ctrl K"}
      </Kbd>
    </Button>
  );
};

/** The search of the site. ⌘K, Ctrl K or `/` opens it, and Escape closes it. */
export default function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const openOnShortcut = (event: KeyboardEvent) => {
      if (!isShortcut(event)) return;
      event.preventDefault();
      setIsOpen(true);
    };
    window.addEventListener("keydown", openOnShortcut);
    return () => window.removeEventListener("keydown", openOnShortcut);
  }, []);
  return (
    <>
      <SearchButton onClick={() => setIsOpen(true)} />
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        classes={{
          root: "max-sm:[--overlay-padding:1rem]",
          backdrop: "backdrop-blur-xs",
        }}
      >
        <DialogTitle className="max-sm:pt-4">Search</DialogTitle>
        {/* The results scroll and not the whole content, so the field stays in view. */}
        <DialogContent className="flex flex-col">
          {/* Without it, a form that does not load would replace the whole site with the error page. */}
          <LoadBoundary title="The search did not load">
            <Suspense
              fallback={
                <Skeleton
                  variant="rounded"
                  width="100%"
                  // The height of the search field, which is higher where a finger points.
                  className="h-10 pointer-coarse:h-11"
                />
              }
            >
              <SearchForm onClose={() => setIsOpen(false)} />
            </Suspense>
          </LoadBoundary>
        </DialogContent>
      </Dialog>
    </>
  );
}
