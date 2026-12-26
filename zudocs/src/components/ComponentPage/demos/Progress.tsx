import { Progress } from "@zuccadev-labs/zuix-zui";

export default function ProgressDemo() {
  return <Progress label="Upload progress" value={64} max={100} showValue />;
}
