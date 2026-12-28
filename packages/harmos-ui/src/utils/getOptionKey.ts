import { type SelectOption } from "../components/Select";

/**
 * Returns the React key of an option. Every object has the same text, `"[object Object]"`, so an
 * option with an object as its value takes its label.
 */
export default function getOptionKey({ value, label }: SelectOption<unknown>) {
  return typeof value === "object" ? label : String(value);
}
