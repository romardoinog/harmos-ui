import { useRef, useState } from "react";
import {
  Alert,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardHeader,
  FormControlLabel,
  Slider,
  Switch,
} from "@romardoinog/harmos-ui";

const PAUSES = [
  { label: "1 hour", state: "Paused for 1 hour" },
  { label: "Today", state: "Paused for today" },
  { label: "Always", state: "Paused until you resume" },
] as const;

type Pause = (typeof PAUSES)[number];

interface PauseControlsProps {
  /** The picked pause, or null while notifications are on. */
  pause: Pause | null;
  onChange: (pause: Pause | null) => void;
}

const PauseControls = ({ pause, onChange }: PauseControlsProps) => {
  const groupRef = useRef<HTMLDivElement>(null);

  const resume = () => {
    onChange(null);
    // The Resume button leaves the page, so the keyboard focus moves to the pause buttons.
    groupRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <ButtonGroup ref={groupRef} tabIndex={-1} aria-label="Pause">
        {PAUSES.map((item) => (
          <Button
            key={item.label}
            variant={item === pause ? "contained" : "outlined"}
            aria-pressed={item === pause}
            onClick={() => onChange(item)}
            // The three buttons stand in one row, and a narrow column has no room for the full padding.
            className="@max-[18rem]:px-1.5"
          >
            {item.label}
          </Button>
        ))}
      </ButtonGroup>
      <div className="flex min-h-10 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted">
          {pause == null ? "Notifications are on" : pause.state}
        </p>
        {pause == null ? null : <Button onClick={resume}>Resume</Button>}
      </div>
    </div>
  );
};

interface Settings {
  hasSummary: boolean;
  hasSound: boolean;
  volume: number;
  pause: Pause | null;
}

const FIRST_SETTINGS: Settings = {
  hasSummary: true,
  hasSound: false,
  volume: 40,
  pause: null,
};

/** The notifications tile of the showcase. After the first change, an alert under the card says that the changes are saved. */
export default function ShowcaseNotificationsTile() {
  const [settings, setSettings] = useState(FIRST_SETTINGS);
  const { hasSummary, hasSound, volume, pause } = settings;

  const change = (changed: Partial<Settings>) =>
    setSettings({ ...settings, ...changed });

  return (
    // `@container` lets the pause buttons follow the width of this column, which is narrow just above `xl` too.
    <div className="@container">
      <Card>
        <CardHeader title="Notifications" />
        <CardContent className="flex flex-col gap-4">
          <FormControlLabel
            label="Email me a summary"
            control={
              <Switch
                checked={hasSummary}
                onChange={(_, checked) => change({ hasSummary: checked })}
              />
            }
          />
          <FormControlLabel
            label="Play a sound"
            control={
              <Switch
                checked={hasSound}
                onChange={(_, checked) => change({ hasSound: checked })}
              />
            }
          />
          <Slider
            aria-label="Volume"
            disabled={!hasSound}
            value={volume}
            onChange={(_, value) => change({ volume: value })}
          />
          <PauseControls
            pause={pause}
            onChange={(next) => change({ pause: next })}
          />
        </CardContent>
      </Card>
      {/* A screen reader announces text that enters a status element which is already on the page. */}
      <div role="status">
        {/* Each change makes a new object, so the first object means that nothing changed. */}
        {settings === FIRST_SETTINGS ? null : (
          <Alert severity="success" role="presentation" className="mt-5">
            Your changes are saved.
          </Alert>
        )}
      </div>
    </div>
  );
}
