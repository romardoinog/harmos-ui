import { Alert } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <Alert severity="info">Standard</Alert>
      <Alert severity="info" variant="outlined">
        Outlined
      </Alert>
      <Alert severity="info" variant="filled">
        Filled
      </Alert>
    </>
  );
}
