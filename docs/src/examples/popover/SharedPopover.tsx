import { useState } from "react";
import { Button, Popover } from "@romardoinog/harmos-ui";

const MEMBERS = [
  { name: "Ana", task: "Ana writes the texts." },
  { name: "Ben", task: "Ben takes the pictures." },
  { name: "Carla", task: "Carla checks the plan." },
] as const;

export default function SharedPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<Element | null>(null);
  const [task, setTask] = useState("");
  return (
    <>
      {MEMBERS.map((member) => (
        <Button
          key={member.name}
          variant="outlined"
          onClick={(event) => {
            setAnchorEl(event.currentTarget);
            setTask(member.task);
            setIsOpen(true);
          }}
        >
          {member.name}
        </Button>
      ))}
      <Popover
        aria-label="Task"
        open={isOpen}
        anchorEl={anchorEl}
        onClose={() => setIsOpen(false)}
      >
        {task}
      </Popover>
    </>
  );
}
