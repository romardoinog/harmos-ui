import { Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
] as const;

export default function ManyTabs() {
  return (
    <Tabs
      aria-label="Months"
      defaultValue="January"
      className="w-full max-w-md"
      tabs={MONTHS.map((month) => (
        <Tab key={month} value={month} label={month} />
      ))}
    >
      {MONTHS.map((month) => (
        <TabPanel key={month} value={month}>
          The plan for {month}.
        </TabPanel>
      ))}
    </Tabs>
  );
}
