import { Masonry, Paper } from "@romardoinog/harmos-ui";

const NOTES = [
  "1. Buy soil.",
  "2. Ask Ben for the large pot. He used it for the lemon tree last year.",
  "3. Water the fern on Monday.",
  "4. Move the cactus to the window. It needs more sun than it gets on the shelf.",
  "5. Order seeds.",
] as const;

export default function Notes() {
  return (
    <Masonry>
      {NOTES.map((note) => (
        <Paper key={note} className="rounded-2xl p-4 text-sm">
          {note}
        </Paper>
      ))}
    </Masonry>
  );
}
