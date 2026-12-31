import { Timeline, TimelineItem } from "@romardoinog/harmos-ui";

export default function Colours() {
  return (
    <Timeline>
      <TimelineItem color="success">The backup is complete</TimelineItem>
      <TimelineItem color="warning">The disk is almost full</TimelineItem>
      <TimelineItem color="error">The backup failed</TimelineItem>
      <TimelineItem color="secondary" variant="outlined">
        The next backup starts at 22:00
      </TimelineItem>
    </Timeline>
  );
}
