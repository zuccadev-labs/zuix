import { useRef } from "react";
import { Button, IconButton, Input, Popover } from "@zuccadev-labs/zuix-zui";

export default function PopoverDemo() {
  const dnsField = useRef<HTMLSpanElement | null>(null);
  return (
    <>
      <Popover trigger={<Button>Usage</Button>} label="Usage details" width={280}>
        <p>1,204 requests this month.</p>
      </Popover>
      <span ref={dnsField}>
        <Input aria-label="Domain" defaultValue="zuix.dev" />
      </span>
      <Popover
        label="DNS help"
        anchor={dnsField}
        arrow
        showClose
        align="start"
        trigger={<IconButton icon="question-mark-circle" label="DNS help" />}
      >
        Point an A record to 76.76.21.21.
      </Popover>
    </>
  );
}
