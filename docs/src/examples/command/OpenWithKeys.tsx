import { useEffect, useState } from "react";
import {
  Button,
  CommandDialog,
  type CommandGroup,
  Kbd,
  KbdGroup,
} from "@romardoinog/harmos-ui";

const ACTIONS: ReadonlyArray<CommandGroup> = [
  {
    label: "Tasks",
    options: [
      { value: "new", label: "New task" },
      { value: "today", label: "Show the tasks of today" },
      { value: "done", label: "Hide the finished tasks" },
    ],
  },
];

export default function OpenWithKeys() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const openOnKeys = (event: KeyboardEvent) => {
      const hasModifier = event.ctrlKey || event.metaKey;
      if (!hasModifier || event.key.toLowerCase() !== "j") return;
      event.preventDefault();
      setIsOpen(true);
    };
    window.addEventListener("keydown", openOnKeys);
    return () => window.removeEventListener("keydown", openOnKeys);
  }, []);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Open the actions
      </Button>
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>J</Kbd>
      </KbdGroup>
      <CommandDialog
        aria-label="Actions for tasks"
        open={isOpen}
        onClose={() => setIsOpen(false)}
        groups={ACTIONS}
      />
    </>
  );
}
