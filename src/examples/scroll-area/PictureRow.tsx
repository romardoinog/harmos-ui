import { AspectRatio, ScrollArea } from "@romardoinog/harmos-ui";

const PICTURES = [
  { name: "Hills", src: "/images/hill.svg", alt: "Blue hills below the sun" },
  { name: "Sea", src: "/images/sea.svg", alt: "The sea in the evening" },
  { name: "City", src: "/images/city.svg", alt: "Houses of a city" },
  { name: "Moon", src: "/images/moon.svg", alt: "The moon at night" },
] as const;

export default function PictureRow() {
  return (
    <ScrollArea
      orientation="horizontal"
      className="max-w-md rounded-2xl border border-line bg-card"
    >
      <div className="flex w-max gap-4 p-4">
        {PICTURES.map(({ name, src, alt }) => (
          <figure key={name} className="w-40">
            <AspectRatio ratio={4 / 3} className="rounded-xl">
              <img src={src} alt={alt} />
            </AspectRatio>
            <figcaption className="mt-2 text-sm text-muted">{name}</figcaption>
          </figure>
        ))}
      </div>
    </ScrollArea>
  );
}
