import { Button, Tooltip } from "@romardoinog/harmos-ui";

export default function Delay() {
  return (
    <>
      <Tooltip title="Opens at once" enterDelay={0}>
        <Button variant="outlined">No delay</Button>
      </Tooltip>
      <Tooltip title="Opens after one second" enterDelay={1000}>
        <Button variant="outlined">One second</Button>
      </Tooltip>
    </>
  );
}
