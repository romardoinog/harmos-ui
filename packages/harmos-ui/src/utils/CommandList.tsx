import { Combobox } from "@base-ui/react/combobox";

import { type CommandGroup, type CommandOption } from "../components/Command";

/** A group as `Combobox` gives it back: `items` holds only the options that match the text. */
interface MatchingGroup extends CommandGroup {
  items: ReadonlyArray<CommandOption>;
  /** The place among all groups. It stays the same while a search hides other groups. */
  position: number;
}

/** The groups of a `Command` that match its text, or the text for an empty list. */
export default function CommandList({
  label,
  emptyText,
  slot,
}: {
  /** The name of the list for a screen reader. */
  label: string;
  emptyText: string;
  slot: Readonly<
    Record<
      | "list"
      | "group"
      | "groupLabel"
      | "option"
      | "icon"
      | "shortcut"
      | "empty",
      string
    >
  >;
}) {
  return (
    <>
      <Combobox.Empty className={slot.empty}>{emptyText}</Combobox.Empty>
      <Combobox.List aria-label={label} className={slot.list}>
        {(group: MatchingGroup) => (
          <Combobox.Group
            // Two groups can have the same label, so the label is no key.
            key={group.position}
            items={group.items}
            className={slot.group}
          >
            {group.label == null ? null : (
              <Combobox.GroupLabel className={slot.groupLabel}>
                {group.label}
              </Combobox.GroupLabel>
            )}
            <Combobox.Collection>
              {(option: CommandOption) => (
                <Row key={option.value} option={option} slot={slot} />
              )}
            </Combobox.Collection>
          </Combobox.Group>
        )}
      </Combobox.List>
    </>
  );
}

/** One option of the list. */
function Row({
  option,
  slot,
}: {
  option: CommandOption;
  slot: Readonly<Record<"option" | "icon" | "shortcut", string>>;
}) {
  const { label, icon = null, shortcut = null, disabled } = option;
  return (
    <Combobox.Item value={option} disabled={disabled} className={slot.option}>
      {icon == null ? null : <span className={slot.icon}>{icon}</span>}
      <span className="min-w-0 truncate">{label}</span>
      {shortcut == null ? null : (
        <span className={slot.shortcut}>{shortcut}</span>
      )}
    </Combobox.Item>
  );
}
