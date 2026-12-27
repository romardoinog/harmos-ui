import { Button, Collapsible } from "@romardoinog/harmos-ui";

export default function Disabled() {
  return (
    <Collapsible
      disabled
      trigger={<Button variant="outlined">Invoices</Button>}
    >
      There are no invoices yet.
    </Collapsible>
  );
}
