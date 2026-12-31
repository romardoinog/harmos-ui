import { useState } from "react";
import { AspectRatio, Button, Carousel } from "@romardoinog/harmos-ui";

const PICTURES = [
  { name: "Hills", src: "/images/hill.svg", alt: "Blue hills below the sun" },
  { name: "Sea", src: "/images/sea.svg", alt: "The sea" },
  { name: "City", src: "/images/city.svg", alt: "A city" },
  { name: "Moon", src: "/images/moon.svg", alt: "The moon at night" },
] as const;

export default function Controlled() {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Carousel
        aria-label="Places"
        index={index}
        onChange={setIndex}
        hideArrows
      >
        {PICTURES.map(({ src, alt }) => (
          <AspectRatio key={src} className="rounded-2xl border border-line">
            <img src={src} alt={alt} />
          </AspectRatio>
        ))}
      </Carousel>
      <div className="flex flex-wrap gap-2">
        {PICTURES.map(({ name }, place) => (
          <Button
            key={name}
            size="small"
            variant={place === index ? "contained" : "outlined"}
            aria-pressed={place === index}
            onClick={() => setIndex(place)}
          >
            {name}
          </Button>
        ))}
      </div>
      <p className="text-sm text-muted">
        Picture {index + 1} of {PICTURES.length}
      </p>
    </div>
  );
}
