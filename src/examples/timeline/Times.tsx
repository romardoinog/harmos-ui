import { Timeline, TimelineItem } from "@romardoinog/harmos-ui";

export default function Times() {
  return (
    <Timeline>
      <TimelineItem oppositeContent="9:00">Doors open</TimelineItem>
      <TimelineItem oppositeContent="9:30">First talk</TimelineItem>
      <TimelineItem oppositeContent="12:00">Lunch</TimelineItem>
    </Timeline>
  );
}
