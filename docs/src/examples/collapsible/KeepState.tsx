import { Button, Collapsible, TextField } from "@romardoinog/harmos-ui";

export default function KeepState() {
  return (
    <Collapsible
      keepMounted
      className="w-full max-w-sm"
      trigger={<Button variant="outlined">Add a note</Button>}
    >
      {/* The panel cuts what is outside it. The padding leaves room for the focus ring. */}
      <div className="px-1 pt-3 pb-1">
        <TextField label="Note for the driver" fullWidth />
      </div>
    </Collapsible>
  );
}
