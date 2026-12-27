import {
  ScrollArea,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@romardoinog/harmos-ui";

const ROOMS = ["Hall", "Studio", "Library", "Kitchen", "Garden"] as const;
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

export default function BothWays() {
  return (
    <ScrollArea
      orientation="both"
      className="h-64 max-w-xs rounded-2xl border border-line bg-card"
    >
      <Table aria-label="Free rooms on Monday" className="w-max">
        <TableHead>
          <TableRow>
            <TableCell>Hour</TableCell>
            {ROOMS.map((room) => (
              <TableCell key={room}>{room}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {HOURS.map((hour) => (
            <TableRow key={hour}>
              <TableCell>{hour}:00</TableCell>
              {ROOMS.map((room, index) => (
                <TableCell key={room}>
                  {(hour + index) % 3 === 0 ? "Taken" : "Free"}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollArea>
  );
}
