import { useState } from "react";
import { Calendar, Card, CardContent } from "@romardoinog/harmos-ui";

/** The calendar tile of the showcase, which keeps the picked day. */
export default function ShowcaseCalendarTile({
  className,
}: {
  className?: string;
}) {
  // A fixed first day gives the prerendered HTML and the first client render the same month.
  const [date, setDate] = useState<Date | null>(new Date(2027, 0, 15));

  return (
    <Card className={className}>
      {/* The small padding leaves room for the seven days in a narrow column. */}
      <CardContent className="flex justify-center p-2">
        <Calendar
          aria-label="Day of the review"
          value={date}
          onChange={setDate}
        />
      </CardContent>
    </Card>
  );
}
