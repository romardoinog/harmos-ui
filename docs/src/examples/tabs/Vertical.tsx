import { Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

export default function Vertical() {
  return (
    <Tabs
      aria-label="Settings"
      defaultValue="profile"
      orientation="vertical"
      className="w-full"
      tabs={
        <>
          <Tab value="profile" label="Profile" />
          <Tab value="emails" label="Emails" />
          <Tab value="safety" label="Safety" />
        </>
      }
    >
      <TabPanel value="profile">Your name and your picture.</TabPanel>
      <TabPanel value="emails">The emails that we send you.</TabPanel>
      <TabPanel value="safety">Your password and your devices.</TabPanel>
    </Tabs>
  );
}
