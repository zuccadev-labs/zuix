import { Slider } from "@zuccadev-labs/zuix-zui";

export default function SliderDemo() {
  return <Slider aria-label="Volume" defaultValue={[60]} max={100} step={5} />;
}
