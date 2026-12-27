import Popover from "@romardoinog/harmos-ui/Popover";
import SvgIcon from "@romardoinog/harmos-ui/SvgIcon";

import { type CellParams } from "../../types/column";
import useLabels from "../shell/use-labels";
import CellButton from "./CellButton";

/** The start of a long text, with a button that opens the whole text. */
export default function LongTextCell({ params }: { params: CellParams }) {
  const { showFullText } = useLabels();
  const { colDef, formattedValue, tabIndex } = params;
  return (
    <div className="flex min-w-0 flex-auto items-center gap-1">
      {/* A card and a row with the height of its content show the first three lines. Behind a text at
          the end, the three dots stand outside of the lines, and the padding is their place. The
          margin takes it back, so no text moves. */}
      <span className="min-w-0 flex-auto truncate group-data-auto/row:-me-3 group-data-auto/row:line-clamp-3 group-data-auto/row:pe-3 group-data-auto/row:whitespace-normal">
        {formattedValue}
      </span>
      <Popover
        aria-label={colDef.headerName}
        placement="bottom-end"
        trigger={
          <CellButton
            aria-label={showFullText}
            tabIndex={tabIndex}
            // The smaller corner keeps this narrow button from looking like a pill.
            className="text-muted pointer-fine:w-6 pointer-fine:rounded-lg"
          >
            <SvgIcon
              fontSize="inherit"
              className="fill-none stroke-current stroke-2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"
              />
            </SvgIcon>
          </CellButton>
        }
      >
        <p className="max-w-prose whitespace-pre-wrap wrap-anywhere">
          {formattedValue}
        </p>
      </Popover>
    </div>
  );
}
