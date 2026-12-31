import { DatePicker } from "@romardoinog/harmos-ui";
import { es } from "react-day-picker/locale";

export default function Language() {
  return (
    <DatePicker
      clearable
      label="Fecha de entrega"
      placeholder="Elige una fecha"
      clearLabel="Borrar"
      locale={es}
      defaultValue={new Date(2027, 0, 15)}
      className="max-w-sm"
    />
  );
}
