import { Button } from "@romardoinog/harmos-ui";

/** The bar under an example, with the button that opens and closes its code. */
export default function ExampleCardBar({
  codeId,
  isOpen,
  onToggle,
}: {
  /** The `id` of the region that holds the code. */
  codeId: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    // The stored heights in `src/content/exampleHeights.json` count 57px here: the 56px of `h-14`
    // and the line, which `box-content` keeps outside of them.
    <div className="box-content flex h-14 items-center justify-end border-t border-line px-3">
      {/* The name states the action, so the button has no `aria-expanded`. */}
      <Button
        variant="text"
        size="small"
        aria-controls={codeId}
        onClick={onToggle}
      >
        {isOpen ? "Hide code" : "Show code"}
      </Button>
    </div>
  );
}
