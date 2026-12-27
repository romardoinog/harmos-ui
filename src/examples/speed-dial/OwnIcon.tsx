import { SpeedDial, SpeedDialAction } from "@romardoinog/harmos-ui";

import { Link, Mail, Printer, Share2 } from "lucide-react";

export default function OwnIcon() {
  return (
    <div className="relative isolate h-72 w-full rounded-2xl bg-panel">
      <SpeedDial
        aria-label="Share this page"
        color="secondary"
        icon={<Share2 />}
        className="absolute"
        classes={{ icon: "group-data-popup-open/dial:rotate-0" }}
      >
        <SpeedDialAction label="Copy the link" icon={<Link />} />
        <SpeedDialAction label="Send by email" icon={<Mail />} />
        <SpeedDialAction label="Print" icon={<Printer />} />
      </SpeedDial>
    </div>
  );
}
