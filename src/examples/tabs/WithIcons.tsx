import { Chip, Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

import { Archive, Inbox } from "lucide-react";

export default function WithIcons() {
  return (
    <Tabs
      aria-label="Messages"
      defaultValue="inbox"
      className="w-full"
      tabs={
        <>
          <Tab
            value="inbox"
            icon={<Inbox />}
            label={
              <>
                Inbox <Chip label="4" size="small" />
              </>
            }
          />
          <Tab value="archive" icon={<Archive />} label="Archive" />
        </>
      }
    >
      <TabPanel value="inbox">You have 4 new messages.</TabPanel>
      <TabPanel value="archive">The archive is empty.</TabPanel>
    </Tabs>
  );
}
