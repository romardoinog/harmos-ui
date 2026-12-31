import { useState } from "react";
import {
  Button,
  ButtonGroup,
  Menu,
  MenuItem,
  useSnackbar,
} from "@romardoinog/harmos-ui";
import { trimPathRight, useMatch } from "@tanstack/react-router";

import useCopied from "../../hooks/useCopied";
import { getPagePrompt } from "../../utils/getPagePrompt";

import { Check, ChevronDown, Copy, ExternalLink, FileText } from "lucide-react";

/** The chats that the menu opens. A chat gets no text in its address, so a person pastes the prompt. */
const CHATS = [
  { label: "Open in Claude", href: "https://claude.ai/new" },
  { label: "Open in ChatGPT", href: "https://chatgpt.com/" },
] as const;

const LOAD_ERROR =
  "The text of this page did not load. Check your connection and try again.";
const COPY_ERROR =
  "The browser did not copy the prompt. Choose View as Markdown in the menu and copy the text yourself.";

const prompts = new Map<string, Promise<string>>();

async function fetchPrompt(path: string, title: string): Promise<string> {
  try {
    const response = await fetch(path);
    // The answer to a wrong address is a page too, and it must not reach the clipboard.
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return getPagePrompt(title, await response.text());
  } catch (error) {
    // Without this, each later call would get the same failed promise.
    prompts.delete(path);
    throw error;
  }
}

/** Loads the prompt of the page with the Markdown file at `path`, once until a load fails. */
function loadPrompt(path: string, title: string): Promise<string> {
  const prompt = prompts.get(path) ?? fetchPrompt(path, title);
  prompts.set(path, prompt);
  return prompt;
}

async function toBlob(text: Promise<string>): Promise<Blob> {
  return new Blob([await text], { type: "text/plain" });
}

/** Copies the prompt, and returns the message of a failure or null. */
async function copyPrompt(prompt: Promise<string>): Promise<string | null> {
  try {
    // Safari copies only inside the click, so the call gets the promise and does not wait for the text.
    const item = new ClipboardItem({ "text/plain": toBlob(prompt) });
    await navigator.clipboard.write([item]);
    return null;
  } catch {
    const [loaded] = await Promise.allSettled([prompt]);
    return loaded.status === "rejected" ? LOAD_ERROR : COPY_ERROR;
  }
}

/** Returns the address of the Markdown file of the open page. */
function useMarkdownPath(): string {
  // The match changes together with the page. The location changes before the next page shows.
  const pathname = useMatch({
    strict: false,
    select: (match) => match.pathname,
  });
  // As in `NavMenu`: the path without the slash that a static host can add.
  return `${trimPathRight(pathname)}.md`;
}

/** Copies the prompt of a page and tells the person about a failure. `copy` returns whether it worked. */
function usePromptCopy(path: string, title: string) {
  const { isCopied, showCopied } = useCopied();
  const { enqueueSnackbar } = useSnackbar();
  const copy = async (): Promise<boolean> => {
    const message = await copyPrompt(loadPrompt(path, title));
    if (message != null) {
      enqueueSnackbar({ message, severity: "error" });
      return false;
    }
    showCopied();
    return true;
  };
  return { isCopied, copy };
}

interface AgentMenuProps {
  /** The arrow button while the menu is open, else null. */
  anchor: Element | null;
  markdownPath: string;
  onCopy: () => Promise<boolean>;
  onClose: () => void;
}

function AgentMenu({ anchor, markdownPath, onCopy, onClose }: AgentMenuProps) {
  const { enqueueSnackbar } = useSnackbar();
  const openChat = async (href: string) => {
    // The new tab takes the focus, and a page without the focus cannot copy. So the copy ends first.
    if (!(await onCopy())) return;
    const openTab = () => window.open(href, "_blank", "noopener");
    enqueueSnackbar({
      message: "The prompt is copied. Paste it in the chat.",
      severity: "success",
      // Safari can block a tab that opens after the copy, and `noopener` hides that. A press here is a new click.
      action: { label: "Open the chat", onClick: openTab },
    });
    openTab();
  };
  return (
    <Menu
      open={anchor != null}
      onClose={onClose}
      anchorEl={anchor}
      placement="bottom-end"
    >
      {CHATS.map(({ label, href }) => (
        <MenuItem
          key={href}
          icon={<ExternalLink />}
          onClick={() => openChat(href)}
        >
          {label}
        </MenuItem>
      ))}
      <MenuItem
        icon={<FileText />}
        render={<a href={markdownPath} target="_blank" rel="noopener" />}
      >
        View as Markdown
      </MenuItem>
    </Menu>
  );
}

/** Hands the open page to an AI agent: a button that copies its prompt, and a menu with the other ways. */
export default function AgentButton({ title }: { title: string }) {
  const [menuAnchor, setMenuAnchor] = useState<Element | null>(null);
  const markdownPath = useMarkdownPath();
  const { isCopied, copy } = usePromptCopy(markdownPath, title);
  // Loads the text before the press. A failure shows its message only after a press.
  const preload = () =>
    void Promise.allSettled([loadPrompt(markdownPath, title)]);
  return (
    <>
      <ButtonGroup
        size="small"
        color="secondary"
        aria-label="Use this page with an agent"
        onPointerEnter={preload}
        onFocus={preload}
        className="shrink-0"
      >
        <Button
          startIcon={isCopied ? <Check /> : <Copy />}
          onClick={copy}
          title="Copy this page as Markdown, with an instruction for an AI agent"
          // The shorter "Copied" keeps the width, so the arrow does not move under the pointer.
          className="min-w-38"
        >
          {isCopied ? "Copied" : "Copy as prompt"}
        </Button>
        <Button
          aria-label="More ways to use this page with an agent"
          aria-haspopup="menu"
          aria-expanded={menuAnchor != null}
          onClick={(event) => setMenuAnchor(event.currentTarget)}
          className="pointer-coarse:min-w-11"
        >
          <ChevronDown />
        </Button>
      </ButtonGroup>
      {/* With `trigger`, an open menu adds elements beside the arrow, and the group then squares its outer corners. */}
      <AgentMenu
        anchor={menuAnchor}
        markdownPath={markdownPath}
        onCopy={copy}
        onClose={() => setMenuAnchor(null)}
      />
    </>
  );
}
