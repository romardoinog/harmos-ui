import { Alert } from "@romardoinog/harmos-ui";

export default function Severities() {
  return (
    <>
      <Alert severity="success">The order is paid.</Alert>
      <Alert severity="info">The library is closed on Monday.</Alert>
      <Alert severity="warning">Two books are due tomorrow.</Alert>
      <Alert severity="error">The payment did not work.</Alert>
    </>
  );
}
