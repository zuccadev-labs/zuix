import { Meter } from "@zuccadev-labs/zuix-zui";

export default function MeterDemo() {
  return <Meter label="Disk usage" showLabel value={412} max={512} valueLabel="412 GB of 512 GB" warningAt={384} dangerAt={480} />;
}
