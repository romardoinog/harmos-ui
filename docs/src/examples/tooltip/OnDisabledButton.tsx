import { Button, Tooltip } from "@romardoinog/harmos-ui";

export default function OnDisabledButton() {
  return (
    <Tooltip title="Add a book first">
      <span className="inline-flex">
        <Button variant="contained" disabled focusableWhenDisabled>
          Send the order
        </Button>
      </span>
    </Tooltip>
  );
}
