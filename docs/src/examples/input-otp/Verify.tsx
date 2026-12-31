import { useState } from "react";
import { Alert, InputOTP } from "@romardoinog/harmos-ui";

const RIGHT_CODE = "123456";

export default function Verify() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"open" | "wrong" | "right">("open");
  if (status === "right") {
    return <Alert severity="success">The code is right. Welcome back.</Alert>;
  }
  const isWrong = status === "wrong";
  const check = (value: string) => {
    setStatus(value === RIGHT_CODE ? "right" : "wrong");
    setCode("");
  };
  return (
    <InputOTP
      label="Login code"
      helperText={
        isWrong ? "This code is wrong. Try again." : "Type 123456 to log in."
      }
      error={isWrong}
      value={code}
      onChange={(_, value) => {
        setCode(value);
        setStatus("open");
      }}
      onComplete={check}
    />
  );
}
