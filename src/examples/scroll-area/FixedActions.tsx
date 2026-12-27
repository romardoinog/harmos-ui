import { Button, Paper, ScrollArea, Typography } from "@romardoinog/harmos-ui";

const RULES = [
  "Bring each book back within three weeks.",
  "You can keep a book for longer if nobody waits for it.",
  "Tell us if a page is missing or wet.",
  "Eat and drink in the garden, and not between the shelves.",
  "Take phone calls outside.",
  "Children under ten need an adult with them.",
  "The library closes at six in the evening.",
] as const;

export default function FixedActions() {
  return (
    <Paper className="flex h-80 w-full max-w-sm flex-col">
      <Typography variant="h6" className="px-5 pt-5 pb-3">
        Rules of the library
      </Typography>
      <ScrollArea className="flex-1 border-y border-line">
        <ol className="flex list-decimal flex-col gap-3 py-4 ps-10 pe-5 text-sm">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      </ScrollArea>
      <div className="flex justify-end gap-2 p-4">
        <Button>Decline</Button>
        <Button variant="contained">Accept</Button>
      </div>
    </Paper>
  );
}
