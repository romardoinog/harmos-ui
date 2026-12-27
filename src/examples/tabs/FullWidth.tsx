import { Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

export default function FullWidth() {
  return (
    <Tabs
      aria-label="Tasks"
      defaultValue="open"
      variant="fullWidth"
      color="success"
      className="w-full max-w-sm"
      tabs={
        <>
          <Tab value="open" label="Open" />
          <Tab value="done" label="Done" />
        </>
      }
    >
      <TabPanel value="open">Three tasks are open.</TabPanel>
      <TabPanel value="done">You finished 12 tasks this week.</TabPanel>
    </Tabs>
  );
}
