import { SvgIcon } from "@romardoinog/harmos-ui";

const HEART = "M12 20 4.5 12.5A5 5 0 0 1 12 6a5 5 0 0 1 7.5 6.5z";

export default function Sizes() {
  return (
    <>
      <SvgIcon fontSize="inherit">
        <path d={HEART} />
      </SvgIcon>
      <SvgIcon fontSize="small">
        <path d={HEART} />
      </SvgIcon>
      <SvgIcon fontSize="medium">
        <path d={HEART} />
      </SvgIcon>
      <SvgIcon fontSize="large">
        <path d={HEART} />
      </SvgIcon>
    </>
  );
}
