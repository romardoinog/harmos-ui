import { useState } from "react";
import { Button, Calendar } from "@romardoinog/harmos-ui";

const FIRST_DAY = new Date(2027, 0, 4);
const LAST_DAY = new Date(2027, 0, 30);
const TIMES = ["9:00", "10:30", "13:00", "15:30"] as const;

export default function Booking() {
  const [day, setDay] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const pickDay = (date: Date | null) => {
    setDay(date);
    setTime(null);
  };
  return (
    <>
      <Calendar
        aria-label="Day of the visit"
        minDate={FIRST_DAY}
        maxDate={LAST_DAY}
        value={day}
        onChange={pickDay}
      />
      <fieldset
        aria-label="Time of the visit"
        className="grid grid-cols-2 gap-2 sm:grid-cols-1"
      >
        {TIMES.map((item) => (
          <Button
            key={item}
            variant={item === time ? "contained" : "outlined"}
            aria-pressed={item === time}
            disabled={day == null}
            onClick={() => setTime(item)}
          >
            {item}
          </Button>
        ))}
      </fieldset>
    </>
  );
}
