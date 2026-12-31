import { SvgIcon, type SvgIconProps } from "@romardoinog/harmos-ui";

function HouseIcon(props: SvgIconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 3 3 11h2v9h5v-6h4v6h5v-9h2z" />
    </SvgIcon>
  );
}

export default function OwnIcon() {
  return (
    <>
      <HouseIcon titleAccess="Home" />
      <span className="inline-flex items-center gap-2">
        <HouseIcon />
        Home
      </span>
    </>
  );
}
