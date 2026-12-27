import { Avatar, Chip } from "@romardoinog/harmos-ui";

import { Check, Clock } from "lucide-react";

export default function Icons() {
  return (
    <>
      <Chip label="Done" color="success" icon={<Check />} />
      <Chip label="Waiting" color="warning" size="small" icon={<Clock />} />
      <Chip
        label="Ana Cruz"
        icon={
          <Avatar
            src="/images/hill.svg"
            alt=""
            variant="rounded"
            // It stands 4px from the edge, so its corner is the one of the chip minus 4px.
            className="-ms-2.25 size-6 rounded-lg"
          />
        }
      />
    </>
  );
}
