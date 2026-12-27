import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@romardoinog/harmos-ui";

export default function OwnContent() {
  return (
    <NavigationMenu aria-label="Travel">
      <NavigationMenuItem
        label="Places"
        classes={{ content: "sm:grid-cols-[12rem_14rem]" }}
      >
        <img
          src="/images/city.svg"
          alt="Houses of a city"
          // The corner of the panel minus the 7px of padding and border, so both curves run parallel.
          className="h-32 w-full rounded-[calc(var(--radius-2xl)-0.4375rem*var(--corner-scale,1))] object-cover sm:h-full"
        />
        <div>
          <NavigationMenuLink
            href="#api"
            title="Cities"
            description="Three days, by train."
          />
          <NavigationMenuLink
            href="#api"
            title="Beaches"
            description="One week at the sea."
          />
        </div>
      </NavigationMenuItem>
      <NavigationMenuItem label="Questions" href="#api" />
    </NavigationMenu>
  );
}
