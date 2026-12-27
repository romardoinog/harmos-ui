import { Trace, TraceItem } from "@romardoinog/harmos-ui";

import { FileText, Pencil, Search } from "lucide-react";

export default function Icons() {
  return (
    <Trace aria-label="Steps of the assistant">
      <TraceItem icon={<Search />} title="Searched for the opening hours" />
      <TraceItem
        icon={<FileText />}
        title="Read two pages"
        description="Opening hours, Holidays in January"
      />
      <TraceItem icon={<Pencil />} title="Wrote the answer" />
    </Trace>
  );
}
