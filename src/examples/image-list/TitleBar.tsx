import { IconButton, ImageList, ImageListItem } from "@romardoinog/harmos-ui";

import { Info } from "lucide-react";

const PICTURES = [
  {
    src: "/images/sea.svg",
    alt: "The sun over the sea",
    title: "Evening at the sea",
    author: "Ana Cruz",
  },
  {
    src: "/images/moon.svg",
    alt: "A white moon in a dark sky",
    title: "Moon at midnight",
    author: "Ben Reyes",
  },
] as const;

export default function TitleBar() {
  return (
    <ImageList cols={{ xs: 1, sm: 2 }} rowHeight={200}>
      {PICTURES.map(({ src, alt, title, author }) => (
        <ImageListItem
          key={src}
          className="border border-line"
          title={title}
          subtitle={author}
          action={
            <IconButton color="inherit" aria-label={`Details of ${title}`}>
              <Info />
            </IconButton>
          }
        >
          <img src={src} alt={alt} />
        </ImageListItem>
      ))}
    </ImageList>
  );
}
