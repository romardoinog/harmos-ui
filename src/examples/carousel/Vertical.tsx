import { Carousel } from "@romardoinog/harmos-ui";

const PICTURES = [
  { src: "/images/moon.svg", alt: "The moon at night" },
  { src: "/images/city.svg", alt: "A city" },
  { src: "/images/hill.svg", alt: "Blue hills below the sun" },
] as const;

export default function Vertical() {
  return (
    <Carousel
      aria-label="Pictures from top to bottom"
      orientation="vertical"
      className="max-w-sm"
      classes={{ viewport: "h-56" }}
    >
      {PICTURES.map(({ src, alt }) => (
        <img
          key={src}
          src={src}
          alt={alt}
          className="size-full rounded-2xl border border-line object-cover"
        />
      ))}
    </Carousel>
  );
}
