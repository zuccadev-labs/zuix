import { Callout, Kbd } from "@zuccadev-labs/zuix-zui";

export default function CalloutDemo() {
  return (
    <Callout tone="info" title="Tip">
      Press <Kbd>Ctrl</Kbd> <Kbd>K</Kbd> to open the command palette.
    </Callout>
  );
}
