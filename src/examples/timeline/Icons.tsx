import { Timeline, TimelineItem } from "@romardoinog/harmos-ui";

import { BookOpen, Coffee, Moon } from "lucide-react";

export default function Icons() {
  return (
    <Timeline>
      <TimelineItem icon={<Coffee size="1em" />}>Breakfast</TimelineItem>
      <TimelineItem icon={<BookOpen size="1em" />}>Read a book</TimelineItem>
      <TimelineItem icon={<Moon size="1em" />} variant="outlined">
        Sleep
      </TimelineItem>
    </Timeline>
  );
}
