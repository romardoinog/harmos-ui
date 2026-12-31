import { useState } from "react";
import { NumberField } from "@romardoinog/harmos-ui";

const PRICE = 350;

export default function TicketOrder() {
  const [count, setCount] = useState<number | null>(2);
  return (
    <>
      <NumberField
        label="Tickets"
        min={1}
        max={10}
        value={count}
        onChange={(_, value) => setCount(value)}
        decrementLabel="One ticket less"
        incrementLabel="One ticket more"
        className="max-w-48"
      />
      <p className="w-full text-sm text-muted">
        Total: ₱{(count ?? 0) * PRICE}
      </p>
    </>
  );
}
