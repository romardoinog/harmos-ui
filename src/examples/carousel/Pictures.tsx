import { AspectRatio, Carousel } from "@romardoinog/harmos-ui";

const PICTURES = [
  { src: "/images/sea.svg", alt: "The sea" },
  { src: "/images/hill.svg", alt: "Blue hills below the sun" },
  { src: "/images/city.svg", alt: "A city" },
] as const;

export default function Pictures() {
  return (
    <Carousel aria-label="Pictures of the trip" className="max-w-md">
      {PICTURES.map(({ src, alt }) => (
        <AspectRatio key={src} className="rounded-2xl border border-line">
          <img src={src} alt={alt} />
        </AspectRatio>
      ))}
    </Carousel>
  );
}
