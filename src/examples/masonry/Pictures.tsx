import { Masonry } from "@romardoinog/harmos-ui";

const PICTURE = "block w-full rounded-2xl object-cover";

export default function Pictures() {
  return (
    <Masonry columns={2}>
      <img
        src="/images/hill.svg"
        alt="Blue hills under a round sun"
        className={`aspect-square ${PICTURE}`}
      />
      <img
        src="/images/sea.svg"
        alt="The sun over the sea"
        className={`aspect-video ${PICTURE}`}
      />
      <img
        src="/images/city.svg"
        alt="Three towers of a city"
        className={`aspect-video ${PICTURE}`}
      />
      <img
        src="/images/moon.svg"
        alt="A white moon in a dark sky"
        className={`aspect-square ${PICTURE}`}
      />
    </Masonry>
  );
}
