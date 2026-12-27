import { Calendar } from "@romardoinog/harmos-ui";
import { es } from "react-day-picker/locale";

const MEETING = new Date(2027, 0, 15);

export default function Language() {
  return (
    <div className="flex flex-wrap gap-8">
      <Calendar
        aria-label="Día de la reunión"
        locale={es}
        defaultValue={MEETING}
      />
      <Calendar
        aria-label="Day of the meeting"
        weekStartsOn={1}
        defaultValue={MEETING}
      />
    </div>
  );
}
