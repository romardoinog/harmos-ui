import { Kbd, KbdGroup } from "@romardoinog/harmos-ui";

const SHORTCUTS = [
  { action: "Search", keys: ["Ctrl", "K"] },
  { action: "Add a task", keys: ["Shift", "N"] },
  { action: "Undo", keys: ["Ctrl", "Z"] },
] as const;

export default function Shortcuts() {
  return (
    <dl className="flex w-full max-w-xs flex-col gap-3 text-sm">
      {SHORTCUTS.map(({ action, keys }) => (
        <div key={action} className="flex items-center justify-between gap-4">
          <dt>{action}</dt>
          <dd>
            <KbdGroup>
              {keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </KbdGroup>
          </dd>
        </div>
      ))}
    </dl>
  );
}
