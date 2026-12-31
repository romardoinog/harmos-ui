import { useRef, useState } from "react";
import { Button, Tooltip } from "@romardoinog/harmos-ui";

import { Copy } from "lucide-react";

const CODE = "SPRING-25";

export default function Controlled() {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState("Copied");
  const timer = useRef<number | undefined>(undefined);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CODE);
      setResult("Copied");
    } catch {
      setResult("The browser did not copy the code");
    }
    setIsOpen(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIsOpen(false), 1500);
  };
  return (
    <Tooltip title={result} open={isOpen}>
      <Button variant="outlined" startIcon={<Copy />} onClick={copy}>
        Copy {CODE}
      </Button>
    </Tooltip>
  );
}
