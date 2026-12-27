import { ImageList, ImageListItem } from "@romardoinog/harmos-ui";

export default function Quilted() {
  return (
    <ImageList cols={3} rowHeight={140}>
      <ImageListItem cols={2} rows={2} className="border border-line">
        <img src="/images/hill.svg" alt="Blue hills under a round sun" />
      </ImageListItem>
      <ImageListItem className="border border-line">
        <img src="/images/sea.svg" alt="The sun over the sea" />
      </ImageListItem>
      <ImageListItem className="border border-line">
        <img src="/images/moon.svg" alt="A white moon in a dark sky" />
      </ImageListItem>
      <ImageListItem cols={3} className="border border-line">
        <img src="/images/city.svg" alt="Three towers of a city" />
      </ImageListItem>
    </ImageList>
  );
}
