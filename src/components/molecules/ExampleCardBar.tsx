import {
  Tab,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
} from "@romardoinog/harmos-ui";

/** The value of the button for the full width. The other buttons have their width as value. */
const FULL_WIDTH = "full";

function WidthSwitch({
  widths,
  width,
  onChange,
}: {
  widths: ReadonlyArray<number>;
  width: number | null;
  onChange: (width: number | null) => void;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      aria-label="Preview width"
      value={width == null ? FULL_WIDTH : String(width)}
      onChange={(_, value) => {
        // A press on the chosen button reports null. The preview always has a width, so it stays.
        if (value == null) return;
        onChange(value === FULL_WIDTH ? null : Number(value));
      }}
      className="shrink-0"
    >
      {widths.map((option) => (
        <ToggleButton key={option} size="small" value={String(option)}>
          {option} px
        </ToggleButton>
      ))}
      <ToggleButton size="small" value={FULL_WIDTH}>
        Full
      </ToggleButton>
    </ToggleButtonGroup>
  );
}

/**
 * The bar above an example: the tabs Preview and Code, and the width of the preview. The switch
 * of the width shows only with Preview, and only if the page has room for one of `widths`.
 */
export default function ExampleCardBar({
  id,
  title,
  tab,
  onTabChange,
  widths,
  width,
  onWidthChange,
}: {
  /** The start of the ids. The tab `preview` has the id `<id>-preview-tab`, and its panel `<id>-preview`. */
  id: string;
  title: string;
  /** `preview` or `code`. */
  tab: string;
  onTabChange: (tab: string) => void;
  /** The widths in pixels that fit on the page. */
  widths: ReadonlyArray<number>;
  /** One of `widths`, or null for the full width. */
  width: number | null;
  onWidthChange: (width: number | null) => void;
}) {
  return (
    <div className="flex items-end gap-4">
      <Tabs
        aria-label={title}
        value={tab}
        onChange={(_, value) => onTabChange(value)}
        className="flex-1"
        // The `TabPanel` of the library removes its content while another tab shows, so the card
        // brings its own panels, and each tab names its panel here.
        tabs={
          <>
            <Tab
              id={`${id}-preview-tab`}
              aria-controls={`${id}-preview`}
              value="preview"
              label="Preview"
            />
            <Tab
              id={`${id}-code-tab`}
              aria-controls={`${id}-code`}
              value="code"
              label="Code"
            />
          </>
        }
      />
      {tab === "preview" && widths.length > 0 ? (
        <WidthSwitch widths={widths} width={width} onChange={onWidthChange} />
      ) : null}
    </div>
  );
}
