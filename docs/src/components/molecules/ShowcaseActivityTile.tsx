import {
  Card,
  CardContent,
  CardHeader,
  Timeline,
  TimelineItem,
} from "@romardoinog/harmos-ui";

/** The activity tile of the showcase. It holds no focusable element, because the mask can fade it. */
export default function ShowcaseActivityTile() {
  return (
    <Card>
      <CardHeader title="Activity" subheader="Today" />
      <CardContent>
        <Timeline>
          <TimelineItem>Ana invited Ben</TimelineItem>
          <TimelineItem>Carla changed the theme</TimelineItem>
          <TimelineItem>Backup finished</TimelineItem>
        </Timeline>
      </CardContent>
    </Card>
  );
}
