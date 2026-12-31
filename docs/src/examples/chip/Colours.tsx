import { Chip } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <>
      <Chip label="Draft" />
      <Chip label="New" color="primary" />
      <Chip label="Paid" color="success" />
      <Chip label="Due soon" color="warning" />
      <Chip label="Late" color="error" />
      <Chip label="Paid" color="success" variant="outlined" />
      <Chip label="Late" color="error" variant="filled" />
    </>
  );
}
