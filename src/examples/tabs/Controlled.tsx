import { useState } from "react";
import { Button, Tab, TabPanel, Tabs } from "@romardoinog/harmos-ui";

export default function Controlled() {
  const [view, setView] = useState("cart");
  return (
    <Tabs
      aria-label="Order"
      value={view}
      onChange={(_, value) => setView(value)}
      className="w-full"
      tabs={
        <>
          <Tab value="cart" label="Cart" />
          <Tab value="delivery" label="Delivery" />
        </>
      }
    >
      <TabPanel value="cart" className="flex flex-col items-start gap-4">
        Two notebooks and one pen.
        <Button variant="contained" onClick={() => setView("delivery")}>
          Go to the delivery
        </Button>
      </TabPanel>
      <TabPanel value="delivery">The parcel arrives in two days.</TabPanel>
    </Tabs>
  );
}
