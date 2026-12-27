import { useState } from "react";
import {
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  type SidebarProps,
  SidebarProvider,
  SidebarTrigger,
  ToggleButton,
} from "@romardoinog/harmos-ui";

import { House, Settings } from "lucide-react";

const VARIANTS = ["sidebar", "floating", "inset"] as const;

export default function Variants() {
  const [variant, setVariant] = useState<SidebarProps["variant"]>("floating");
  return (
    <>
      {VARIANTS.map((name) => (
        <ToggleButton
          key={name}
          size="small"
          pressed={name === variant}
          onPressedChange={() => setVariant(name)}
        >
          {name}
        </ToggleButton>
      ))}
      <SidebarProvider
        shortcut={null}
        className="h-80 min-h-0 overflow-hidden rounded-4xl border border-line"
      >
        <Sidebar aria-label="App" variant={variant} className="h-auto">
          <SidebarGroup label="App">
            <SidebarItem label="Start" icon={<House />} selected />
            <SidebarItem label="Settings" icon={<Settings />} />
          </SidebarGroup>
        </Sidebar>
        <SidebarInset render={<div />} className="items-start p-3">
          <SidebarTrigger />
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}
