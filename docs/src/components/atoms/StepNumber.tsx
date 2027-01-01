/** The number of a step in a list of steps, in a small tile. */
export default function StepNumber({ value }: { value: number }) {
  return (
    // A screen reader reads the number too: Safari can drop the list when it has no markers.
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10 text-sm font-semibold">
      {value}
    </span>
  );
}
