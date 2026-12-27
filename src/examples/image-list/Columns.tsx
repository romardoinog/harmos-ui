import { ImageList, ImageListItem } from "@romardoinog/harmos-ui";

const PICTURES = [
  { src: "/images/hill.svg", alt: "Blue hills under a round sun" },
  { src: "/images/sea.svg", alt: "The sun over the sea" },
  { src: "/images/city.svg", alt: "Three towers of a city" },
  { src: "/images/moon.svg", alt: "A white moon in a dark sky" },
] as const;

export default function Columns() {
  return (
    <ImageList cols={{ xs: 2, sm: 4 }} gap={4} rowHeight={120}>
      {PICTURES.map(({ src, alt }) => (
        <ImageListItem key={src} className="border border-line">
          <img src={src} alt={alt} />
        </ImageListItem>
      ))}
    </ImageList>
  );
}
