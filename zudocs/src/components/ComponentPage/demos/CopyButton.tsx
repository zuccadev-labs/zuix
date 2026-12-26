import { CopyButton } from "@zuccadev-labs/zuix-zui";

export default function CopyButtonDemo() {
  return (
    <>
      <CopyButton value="zx_live_4f9c2a" label="Copy API key" />
      <CopyButton value="zx_live_4f9c2a" label="Copy API key (small)" size="sm" variant="ghost" />
      <CopyButton value="pnpm add @zuccadev-labs/zuix" variant="outline">
        Copy command
      </CopyButton>
      <CopyButton value="https://example.com/i/8d2k" variant="primary">
        Copy invite link
      </CopyButton>
    </>
  );
}
