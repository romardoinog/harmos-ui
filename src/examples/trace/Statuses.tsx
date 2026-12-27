import { Trace, TraceItem } from "@romardoinog/harmos-ui";

export default function Statuses() {
  return (
    <Trace aria-label="Import of the orders">
      <TraceItem title="Read the file" description="64 orders" />
      <TraceItem
        status="error"
        title="Send the receipt of order 12"
        description="The customer has no email address."
      />
      <TraceItem status="running" title="Send the other receipts" />
      <TraceItem status="pending" title="Write the report" />
    </Trace>
  );
}
