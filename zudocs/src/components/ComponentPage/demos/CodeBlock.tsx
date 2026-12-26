import { CodeBlock } from "@zuccadev-labs/zuix-zui";

export default function CodeBlockDemo() {
  return <CodeBlock title="install.sh" language="bash" code={"pnpm add @zuccadev-labs/zuix\npnpm dev"} />;
}
