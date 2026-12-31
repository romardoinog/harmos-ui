import { type ReactElement, type ReactNode, useRef, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Dialog } from "@base-ui/react/dialog";

import createStyles from "../theme/createStyles";
import { type SlotClasses } from "../theme/types";
import useSlotClasses from "../theme/useSlotClasses";
import useThemeProps from "../theme/useThemeProps";
import CommandList from "../utils/CommandList";
import { ICON_SIZE, POPUP_ITEM } from "../utils/classes";
import { DIALOG_STYLES } from "../utils/dialogStyles";

import { SearchIcon } from "../utils/icons";

const styles = createStyles({
  slots: {
    // The corner of a popup, because the options are rows of a popup.
    root: "tone-primary flex min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-edge bg-card text-ink",
    input:
      "min-h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted pointer-coarse:text-base",
    list: "max-h-80 min-h-0 overflow-y-auto overscroll-contain p-1.5 data-empty:p-0",
    group:
      "not-first:mt-1.5 not-first:border-t not-first:border-line not-first:pt-1.5",
    groupLabel: "px-3 pt-2 pb-1.5 text-xs font-semibold text-muted",
    option: POPUP_ITEM,
    icon: `shrink-0 text-lg text-muted ${ICON_SIZE}`,
    shortcut: "ms-auto shrink-0 ps-4 text-xs text-muted",
    // Without a text it takes no room. It stays in the page, so a screen reader hears a change.
    empty: "px-4 py-8 text-center text-sm text-muted empty:p-0",
  },
});

type CommandSlot =
  | "root"
  | "input"
  | "list"
  | "group"
  | "groupLabel"
  | "option"
  | "icon"
  | "shortcut"
  | "empty";

/** One action of a `Command`. */
export interface CommandOption {
  /** Tells the options apart. It is unique in its group. */
  value: string;
  label: string;
  icon?: ReactNode;
  /** The keys that run the action, for example a `Kbd`. The app itself listens to them. */
  shortcut?: ReactNode;
  /** Other words that find it. */
  keywords?: ReadonlyArray<string>;
  disabled?: boolean;
  onSelect?: () => void;
}

/** Options that belong together. */
export interface CommandGroup {
  label?: string;
  options: ReadonlyArray<CommandOption>;
}

/** The props of `Command`. */
export interface CommandProps {
  /** The actions, in their groups. A search hides each group without a match. */
  groups: ReadonlyArray<CommandGroup>;
  /** Runs after the `onSelect` of the chosen option. */
  onSelect?: (option: CommandOption) => void;
  placeholder?: string;
  /** Shown if no option matches the text. */
  emptyText?: string;
  /** The name of the field and of the list for a screen reader. */
  "aria-label"?: string;
  /**
   * Moves the focus to the search field when it appears. It is off by default. A `CommandDialog`
   * takes the focus without it.
   */
  autoFocus?: boolean;
  className?: string;
  classes?: SlotClasses<CommandSlot>;
}

/** A search field over a list of actions. */
export default function Command(inProps: CommandProps) {
  const {
    groups,
    onSelect,
    placeholder = "Type a command or search",
    emptyText = "No results",
    "aria-label": label = "Commands",
    autoFocus = false,
    className,
    classes,
  } = useThemeProps("Command", inProps);
  const slot = useSlotClasses("Command", styles, { className, classes }, {});
  const [text, setText] = useState("");
  const { contains } = Combobox.useFilter();
  return (
    <div className={slot.root}>
      <Combobox.Root<CommandOption>
        inline
        open
        autoHighlight
        // An action runs and leaves nothing selected.
        value={null}
        inputValue={text}
        onInputValueChange={setText}
        items={groups.map((group, position) => ({
          ...group,
          items: group.options,
          position,
        }))}
        filter={(option, query) =>
          [option.label, ...(option.keywords ?? [])].some((word) =>
            contains(word, query),
          )
        }
        onValueChange={(option) => {
          if (option == null) return;
          setText("");
          option.onSelect?.();
          onSelect?.(option);
        }}
      >
        <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 focus-within:border-(--tone-text)">
          <SearchIcon className="shrink-0 text-lg text-muted" />
          <Combobox.Input
            aria-label={label}
            placeholder={placeholder}
            autoFocus={autoFocus}
            className={slot.input}
          />
        </div>
        <CommandList label={label} emptyText={emptyText} slot={slot} />
      </Combobox.Root>
    </div>
  );
}

const dialogStyles = createStyles({
  slots: {
    ...DIALOG_STYLES.slots,
    // It stands near the top, so it keeps its place while the list gets shorter.
    viewport: `${DIALOG_STYLES.slots.viewport} items-start pt-[max(0.75rem,env(safe-area-inset-top))] sm:items-start sm:pt-[12vh]`,
    root: `${DIALOG_STYLES.slots.root} rounded-2xl sm:max-w-lg`,
    // The parts of the `Command` inside have its look, and the theme can add to it here.
    input: "",
    list: "",
    group: "",
    groupLabel: "",
    option: "",
    icon: "",
    shortcut: "",
    empty: "",
  },
});

/** The props of `CommandDialog`. */
export interface CommandDialogProps extends Omit<CommandProps, "classes"> {
  /** The button that opens the window. Leave it out if the app sets `open` itself. */
  trigger?: ReactElement | null;
  open?: boolean;
  onOpen?: () => void;
  /** Runs when the window closes, also after a pick. */
  onClose?: () => void;
  /** `root` is the window. */
  classes?: SlotClasses<CommandSlot | "backdrop" | "viewport">;
}

/** A `Command` in a window over the page, for example for Ctrl+K. A pick closes it. */
export function CommandDialog(inProps: CommandDialogProps) {
  const {
    trigger = null,
    open,
    onOpen,
    onClose,
    onSelect,
    "aria-label": label = "Commands",
    className,
    classes,
    ...props
  } = useThemeProps("CommandDialog", inProps);
  const { root, backdrop, viewport, ...parts } = useSlotClasses(
    "CommandDialog",
    dialogStyles,
    { className, classes },
    {},
  );
  const actions = useRef<Dialog.Root.Actions | null>(null);
  return (
    <Dialog.Root
      open={open}
      actionsRef={actions}
      onOpenChange={(isOpen) => (isOpen ? onOpen?.() : onClose?.())}
    >
      {trigger == null ? null : <Dialog.Trigger render={trigger} />}
      <Dialog.Portal>
        {/* Without `forceRender`, a window inside another one has no backdrop. */}
        <Dialog.Backdrop forceRender className={backdrop} />
        <Dialog.Viewport className={viewport}>
          <Dialog.Popup aria-label={label} className={root}>
            <Command
              {...props}
              aria-label={label}
              onSelect={(option) => {
                onSelect?.(option);
                actions.current?.close();
              }}
              // The window has the fill, the border and the corners already.
              classes={{
                ...parts,
                root: "rounded-none border-0 bg-transparent",
              }}
            />
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
