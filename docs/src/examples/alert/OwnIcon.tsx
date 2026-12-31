import { Alert } from "@romardoinog/harmos-ui";

import { Truck } from "lucide-react";

export default function OwnIcon() {
  return (
    <>
      <Alert severity="info" icon={<Truck />}>
        Your order is on its way.
      </Alert>
      <Alert severity="info" icon={null}>
        This message has no icon.
      </Alert>
    </>
  );
}
