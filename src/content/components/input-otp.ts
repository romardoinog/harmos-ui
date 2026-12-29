import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "input-otp",
  title: "InputOTP",
  aliases: ["Input OTP"],
  group: "Inputs",
  summary:
    "`InputOTP` is a field for a one-time code, with one box per character. A person can type the code or paste it. For a password or other text, use `TextField`.",
  api: ["InputOTP"],
  examples: [
    {
      file: "Groups",
      title: "Groups",
      text: "The code has 6 digits by default. `groupSize` puts a line after each group of boxes. Then a long code is easier to read.",
    },
    {
      file: "Characters",
      title: "Letters and hidden codes",
      text: '`characters="alphanumeric"` also accepts letters. `mask` hides the characters, as a password field does. `length` sets the number of boxes.',
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default.",
    },
    {
      file: "States",
      title: "States",
      text: "`error` makes the boxes red, and the `helperText` tells the person what is wrong. A `disabled` field takes no input.",
    },
    {
      file: "Verify",
      title: "Check the code",
      text: "`onComplete` runs when the person fills the last empty box. Thus the form needs no button. A wrong code clears the boxes, and the person can start again.",
    },
  ],
} satisfies ComponentDoc;
