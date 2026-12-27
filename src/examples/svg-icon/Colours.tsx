import { SvgIcon } from "@romardoinog/harmos-ui";

const FLAG = "M5 3h2v1h12l-3 5 3 5H7v7H5z";

export default function Colours() {
  return (
    <>
      <SvgIcon>
        <path d={FLAG} />
      </SvgIcon>
      <SvgIcon color="primary">
        <path d={FLAG} />
      </SvgIcon>
      <SvgIcon color="success">
        <path d={FLAG} />
      </SvgIcon>
      <SvgIcon color="warning">
        <path d={FLAG} />
      </SvgIcon>
      <SvgIcon color="error">
        <path d={FLAG} />
      </SvgIcon>
    </>
  );
}
