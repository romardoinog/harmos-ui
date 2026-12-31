import { Timeline, TimelineItem, Typography } from "@romardoinog/harmos-ui";

import { Check, Package, Truck } from "lucide-react";

const EVENTS = [
  {
    title: "Order paid",
    detail: "Monday, 14:05",
    icon: <Check size="1em" />,
    color: "success",
  },
  {
    title: "Parcel packed",
    detail: "Tuesday, 8:20",
    icon: <Package size="1em" />,
    color: "success",
  },
  {
    title: "On its way",
    detail: "It arrives on Thursday.",
    icon: <Truck size="1em" />,
    color: "primary",
  },
] as const;

export default function OrderHistory() {
  return (
    <Timeline>
      {EVENTS.map(({ title, detail, icon, color }) => (
        <TimelineItem key={title} icon={icon} color={color}>
          <Typography variant="subtitle1">{title}</Typography>
          <Typography variant="body2" color="muted">
            {detail}
          </Typography>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
