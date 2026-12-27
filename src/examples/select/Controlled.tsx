import { useState } from "react";
import { Select } from "@romardoinog/harmos-ui";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fil", label: "Filipino" },
  { value: "ja", label: "Japanese" },
];

export default function Controlled() {
  const [language, setLanguage] = useState<string | null>(null);
  return (
    <>
      <Select
        label="Language"
        placeholder="Choose a language"
        options={LANGUAGES}
        value={language}
        onChange={(_, value) => setLanguage(value)}
        className="max-w-sm"
      />
      <p className="w-full text-sm text-muted">Value: {language ?? "null"}</p>
    </>
  );
}
