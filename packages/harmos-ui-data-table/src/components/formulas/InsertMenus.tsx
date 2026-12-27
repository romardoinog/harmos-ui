import { type ReactNode } from "react";
import Button from "@romardoinog/harmos-ui/Button";
import Menu, { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { useTable, useTableValue } from "../../core/table-context";
import { printReference } from "../../features/formulas/utils/formula-text";
import selectFormulaDefinitions from "../../features/formulas/utils/select-formula-definitions";
import useLabels from "../shell/use-labels";

import { ChevronDownIcon } from "@romardoinog/harmos-ui/icons";

function InsertMenu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Menu
      trigger={
        <Button variant="outlined" size="small" endIcon={<ChevronDownIcon />}>
          {label}
        </Button>
      }
    >
      {children}
    </Menu>
  );
}

/** The two menus that write a field or a function into the formula of a computed column. */
export default function InsertMenus({
  ownField,
  onInsert,
}: {
  /** The column itself, which its formula cannot read. */
  ownField: string;
  onInsert: (text: string) => void;
}) {
  const { insertField, insertFunction } = useLabels();
  const { fields, functions } = useTableValue(selectFormulaDefinitions);
  const { api } = useTable();
  return (
    <div className="flex flex-wrap gap-2">
      <InsertMenu label={insertField}>
        {[...fields].map((field) => {
          const column = api.getColumn(field);
          if (field === ownField || column?.type === "actions") return null;
          return (
            <MenuItem
              key={field}
              onClick={() => onInsert(printReference({ kind: "field", field }))}
            >
              {column?.headerName ?? field}
            </MenuItem>
          );
        })}
      </InsertMenu>
      <InsertMenu label={insertFunction}>
        {[...functions.values()].map(({ functionName, description }) => (
          <MenuItem
            key={functionName}
            onClick={() => onInsert(`${functionName}(`)}
          >
            <span className="shrink-0 font-mono">{functionName}</span>
            <span className="min-w-0 truncate text-xs text-muted">
              {description}
            </span>
          </MenuItem>
        ))}
      </InsertMenu>
    </div>
  );
}
