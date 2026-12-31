import { Tab, Tabs } from "@romardoinog/harmos-ui";

/** The bar above an example: the tabs Preview and Code. */
export default function ExampleCardBar({
  id,
  title,
  tab,
  onTabChange,
}: {
  /** The start of the ids. The tab `preview` has the id `<id>-preview-tab`, and its panel `<id>-preview`. */
  id: string;
  title: string;
  /** `preview` or `code`. */
  tab: string;
  onTabChange: (tab: string) => void;
}) {
  return (
    <Tabs
      aria-label={title}
      value={tab}
      onChange={(_, value) => onTabChange(value)}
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
  );
}
