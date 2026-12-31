import { useState } from "react";
import { Button, Chip } from "@romardoinog/harmos-ui";

const MEMBERS = ["Ana", "Ben", "Carla", "Dan"] as const;

export default function Removable() {
  const [members, setMembers] = useState<ReadonlyArray<string>>(MEMBERS);
  return (
    <>
      {members.map((member) => (
        <Chip
          key={member}
          label={member}
          deleteLabel={`Remove ${member}`}
          onDelete={() => setMembers(members.filter((name) => name !== member))}
        />
      ))}
      <Button
        disabled={members.length === MEMBERS.length}
        // A press can turn this button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setMembers(MEMBERS)}
      >
        Reset
      </Button>
    </>
  );
}
