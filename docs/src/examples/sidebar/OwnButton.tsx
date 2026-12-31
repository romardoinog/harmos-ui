import {
  Button,
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  useSidebar,
} from "@romardoinog/harmos-ui";

import { Heart, Music, Radio } from "lucide-react";

function MenuButton() {
  const { isOpen, toggle } = useSidebar();
  return (
    <Button variant="outlined" aria-expanded={isOpen} onClick={toggle}>
      {isOpen ? "Hide the menu" : "Show the menu"}
    </Button>
  );
}

export default function OwnButton() {
  return (
    <SidebarProvider
      defaultOpen={false}
      shortcut={null}
      className="h-80 min-h-0 overflow-hidden rounded-3xl border border-line"
    >
      <Sidebar aria-label="Music" className="h-auto">
        <SidebarGroup label="Music">
          <SidebarItem label="Songs" icon={<Music />} selected />
          <SidebarItem label="Favourites" icon={<Heart />} />
          <SidebarItem label="Radio" icon={<Radio />} />
        </SidebarGroup>
      </Sidebar>
      <SidebarInset render={<div />} className="items-start p-3">
        <MenuButton />
      </SidebarInset>
    </SidebarProvider>
  );
}
