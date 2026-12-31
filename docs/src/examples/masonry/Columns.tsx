import { Masonry } from "@romardoinog/harmos-ui";

const BLOCKS = [
  { name: "A", height: "h-16" },
  { name: "B", height: "h-28" },
  { name: "C", height: "h-20" },
  { name: "D", height: "h-24" },
  { name: "E", height: "h-14" },
  { name: "F", height: "h-20" },
] as const;

export default function Columns() {
  return (
    <Masonry columns={{ xs: 2, sm: 3 }} spacing={2}>
      {BLOCKS.map(({ name, height }) => (
        <div
          key={name}
          className={`grid place-items-center rounded-2xl bg-panel ${height}`}
        >
          {name}
        </div>
      ))}
    </Masonry>
  );
}
