import { Chip, Item, LinearProgress } from "@romardoinog/harmos-ui";

import { Package } from "lucide-react";

export default function HeaderAndFooter() {
  return (
    <Item
      variant="outlined"
      className="max-w-md"
      header={
        <>
          <span className="text-muted">Order 1042</span>
          <Chip size="small" color="info" label="On its way" />
        </>
      }
      icon={<Package />}
      title="Three books for Ana Cruz"
      description="The parcel arrives on Friday."
      footer={<LinearProgress value={60} aria-label="Way of the parcel" />}
    />
  );
}
