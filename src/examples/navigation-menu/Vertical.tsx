import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@romardoinog/harmos-ui";

export default function Vertical() {
  return (
    <NavigationMenu
      aria-label="Account"
      orientation="vertical"
      className="w-48"
    >
      <NavigationMenuItem label="Profile" href="#api" active />
      <NavigationMenuItem label="Orders">
        <NavigationMenuLink href="#api" title="Open orders" />
        <NavigationMenuLink href="#api" title="Old orders" />
      </NavigationMenuItem>
      <NavigationMenuItem label="Settings">
        <NavigationMenuLink href="#api" title="Language" />
        <NavigationMenuLink href="#api" title="Messages by email" />
      </NavigationMenuItem>
    </NavigationMenu>
  );
}
