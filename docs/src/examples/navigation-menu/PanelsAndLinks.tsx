import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@romardoinog/harmos-ui";

export default function PanelsAndLinks() {
  return (
    <NavigationMenu aria-label="Library">
      <NavigationMenuItem label="Books">
        <NavigationMenuLink href="#api" title="New books" />
        <NavigationMenuLink href="#api" title="Novels" />
        <NavigationMenuLink href="#api" title="Books for children" />
      </NavigationMenuItem>
      <NavigationMenuItem label="Visit">
        <NavigationMenuLink href="#api" title="Opening hours" />
        <NavigationMenuLink href="#api" title="How to get here" />
      </NavigationMenuItem>
      <NavigationMenuItem label="Contact" href="#api" />
    </NavigationMenu>
  );
}
