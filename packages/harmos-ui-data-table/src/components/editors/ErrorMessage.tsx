import Popper from "@romardoinog/harmos-ui/Popper";

/** Says why a value is wrong. It stands over the page, so no cell cuts it and nothing moves. */
export default function ErrorMessage({
  id,
  text,
  anchor,
}: {
  id: string;
  text: string | null;
  anchor: Element | null;
}) {
  return (
    <Popper
      open={text != null && anchor != null}
      anchorEl={anchor}
      placement="top-start"
      offset={6}
    >
      <p
        id={id}
        role="alert"
        className="max-w-64 rounded-xl border border-stop bg-overlay px-3 py-2 text-xs text-stop shadow-(--popup-shadow) overlay-filter"
      >
        {text}
      </p>
    </Popper>
  );
}
