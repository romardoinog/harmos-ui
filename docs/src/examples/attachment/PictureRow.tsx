import { Attachment, AttachmentGroup } from "@romardoinog/harmos-ui";

const PICTURES = [
  { file: "hill.svg", alt: "Blue hills below the sun" },
  { file: "sea.svg", alt: "The sea in the evening" },
  { file: "city.svg", alt: "Houses of a city" },
  { file: "moon.svg", alt: "The moon at night" },
] as const;

export default function PictureRow() {
  return (
    <AttachmentGroup className="max-w-full">
      {PICTURES.map(({ file, alt }) => (
        <Attachment
          key={file}
          orientation="vertical"
          image={`/images/${file}`}
          imageAlt={alt}
          title={file}
          description="SVG, 1 KB"
        />
      ))}
    </AttachmentGroup>
  );
}
