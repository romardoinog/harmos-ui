import { Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

export default function Views() {
  return (
    <Tabs
      aria-label="Book"
      defaultValue="about"
      className="w-full"
      tabs={
        <>
          <Tab value="about" label="About" />
          <Tab value="author" label="Author" />
          <Tab value="reviews" label="Reviews" disabled />
        </>
      }
    >
      <TabPanel value="about">A novel about a young woman and love.</TabPanel>
      <TabPanel value="author">Jane Austen wrote six novels.</TabPanel>
      <TabPanel value="reviews">There are no reviews.</TabPanel>
    </Tabs>
  );
}
