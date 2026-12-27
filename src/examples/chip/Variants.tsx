import { Chip } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <Chip label="Soft" />
      <Chip label="Filled" variant="filled" />
      <Chip label="Outlined" variant="outlined" />
      <Chip label="Disabled" disabled />
    </>
  );
}
