import Checkbox from "../components/Checkbox";
import { FormControlLabel, FormGroup } from "../components/FormControl";
import { type Question } from "../components/Questionnaire";
import RadioGroup, { Radio } from "../components/RadioGroup";

/** The options of a question: radios for one answer, else checkboxes. */
export default function QuestionnaireOptions({
  id,
  question: { options, multiple = false },
  chosen,
  onChange,
  slot,
}: {
  id: string;
  question: Question;
  chosen: ReadonlyArray<string>;
  onChange: (chosen: ReadonlyArray<string>) => void;
  slot: Readonly<Record<"options" | "option", string>>;
}) {
  const rows = options.map(({ value, label, description }, index) => {
    const labelId = `${id}-label-${index}`;
    const hintId = `${id}-hint-${index}`;
    // The label holds both texts. The ids keep the description out of the name of the control.
    const names = {
      "aria-labelledby": labelId,
      "aria-describedby": description == null ? undefined : hintId,
    };
    const toggle = (_: Event, isOn: boolean) =>
      onChange(
        isOn ? [...chosen, value] : chosen.filter((other) => other !== value),
      );
    return (
      <FormControlLabel
        key={value}
        className={slot.option}
        control={
          // The box is as high as one line of the label, so the control is centred on the first line.
          <span className="flex h-[1lh] shrink-0 items-center">
            {multiple ? (
              <Checkbox
                {...names}
                checked={chosen.includes(value)}
                onChange={toggle}
              />
            ) : (
              <Radio {...names} value={value} />
            )}
          </span>
        }
        label={
          <>
            <span id={labelId} className="block font-(weight:--label-weight)">
              {label}
            </span>
            {description == null ? null : (
              <span id={hintId} className="block text-sm text-muted">
                {description}
              </span>
            )}
          </>
        }
      />
    );
  });
  if (multiple) return <FormGroup className={slot.options}>{rows}</FormGroup>;
  return (
    <RadioGroup
      aria-labelledby={`${id}-title`}
      // An empty value keeps the group controlled while no option is chosen.
      value={chosen[0] ?? ""}
      onChange={(_, value) => onChange([value])}
      className={slot.options}
    >
      {rows}
    </RadioGroup>
  );
}
