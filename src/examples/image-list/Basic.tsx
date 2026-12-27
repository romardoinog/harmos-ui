import { ImageList, ImageListItem } from "@romardoinog/harmos-ui";

const PICTURES = [
  { src: "/images/hill.svg", alt: "Blue hills under a round sun" },
  { src: "/images/sea.svg", alt: "The sun over the sea" },
  { src: "/images/city.svg", alt: "Three towers of a city" },
] as const;

export default function Basic() {
  return (
    <ImageList cols={3} rowHeight={140}>
      {PICTURES.map(({ src, alt }) => (
        <ImageListItem key={src} className="border border-line">
          <img src={src} alt={alt} />
        </ImageListItem>
      ))}
    </ImageList>
  );
}
