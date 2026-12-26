import { IconButton, Tooltip } from "@zuccadev-labs/zuix-zui";

export default function TooltipDemo() {
  return (
    <Tooltip content="Copy link">
      <IconButton icon="link" label="Copy link" />
    </Tooltip>
  );
}
