import { FormControlLabel } from "@romardoinog/harmos-ui/FormControl";
import Select from "@romardoinog/harmos-ui/Select";
import Switch from "@romardoinog/harmos-ui/Switch";
import TextField from "@romardoinog/harmos-ui/TextField";

import useLabels from "../shell/use-labels";
import { isNumberFormat } from "./computed-definition";

type NumberFormat = Intl.NumberFormatOptions;

const STYLES = ["decimal", "currency", "percent"] as const;

interface NumberFormatFieldsProps {
  /** Undefined for the format that the browser uses without options. */
  value: NumberFormat | undefined;
  onChange: (format: NumberFormat | undefined) => void;
  isLocked: boolean;
}

/** One limit of the digits behind the decimal point. An empty field sets no limit. */
function DecimalsField({
  label,
  value,
  onChange,
  hasError,
  isLocked,
}: {
  label: string;
  value: number | undefined;
  onChange: (decimals: number | undefined) => void;
  hasError: boolean;
  isLocked: boolean;
}) {
  return (
    <TextField
      type="number"
      min={0}
      label={label}
      value={value ?? ""}
      readOnly={isLocked}
      error={hasError}
      onChange={({ currentTarget: { value: text } }) =>
        onChange(text === "" ? undefined : Number(text))
      }
    />
  );
}

/** How a computed column writes its numbers. The options without a field here stay as they are. */
export default function NumberFormatFields({
  value: format = {},
  onChange,
  isLocked,
}: NumberFormatFieldsProps) {
  const labels = useLabels();
  const { style = "decimal", currency = "" } = format;
  const { minimumFractionDigits, maximumFractionDigits } = format;
  const hasWrongDecimals = !isNumberFormat({
    minimumFractionDigits,
    maximumFractionDigits,
  });
  const hasWrongCurrency =
    currency !== "" && !isNumberFormat({ style: "currency", currency });

  const options: Array<{ value: string; label: string }> = STYLES.map(
    (name) => ({ value: name, label: labels.numberStyles[name] }),
  );
  // The app can use a style that a person cannot pick, for example `unit`.
  if (!options.some((option) => option.value === style)) {
    options.push({ value: style, label: style });
  }

  function change(changes: NumberFormat) {
    const next = { ...format, ...changes };
    const isEmpty = Object.values(next).every((option) => option === undefined);
    onChange(isEmpty ? undefined : next);
  }

  function changeStyle(name: string | null) {
    const next = STYLES.find((known) => known === name);
    if (next === undefined || next === style) return;
    change({
      style: next === "decimal" ? undefined : next,
      currency: next === "currency" ? currency : undefined,
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 items-start gap-3">
        <Select
          className="only:col-span-2"
          label={labels.numberStyle}
          disabled={isLocked}
          options={options}
          value={style}
          onChange={(_event, name) => changeStyle(name)}
        />
        {style === "currency" ? (
          <TextField
            label={labels.currencyCode}
            helperText={labels.currencyCodeHint}
            value={currency}
            readOnly={isLocked}
            error={hasWrongCurrency}
            maxLength={3}
            autoComplete="off"
            onChange={(event) =>
              change({ currency: event.currentTarget.value.toUpperCase() })
            }
          />
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-2 items-end gap-3">
          <DecimalsField
            label={labels.minimumDecimals}
            value={minimumFractionDigits}
            hasError={hasWrongDecimals}
            isLocked={isLocked}
            onChange={(decimals) => change({ minimumFractionDigits: decimals })}
          />
          <DecimalsField
            label={labels.maximumDecimals}
            value={maximumFractionDigits}
            hasError={hasWrongDecimals}
            isLocked={isLocked}
            onChange={(decimals) => change({ maximumFractionDigits: decimals })}
          />
        </div>
        <p aria-live="polite" className="text-xs text-stop empty:hidden">
          {hasWrongDecimals ? labels.wrongDecimals : null}
        </p>
      </div>
      <FormControlLabel
        className="min-h-8"
        control={
          <Switch
            checked={format.useGrouping !== false}
            disabled={isLocked}
            onChange={(_event, isGrouped) =>
              change({ useGrouping: isGrouped ? undefined : false })
            }
          />
        }
        label={labels.groupDigits}
      />
    </div>
  );
}
