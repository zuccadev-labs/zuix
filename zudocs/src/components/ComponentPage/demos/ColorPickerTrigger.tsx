import { ColorPickerTrigger } from "@zuccadev-labs/zuix-zui";

export default function ColorPickerTriggerDemo() {
  return (
    <ColorPickerTrigger
      id="demo-accent"
      defaultValue="#8b5cf6"
      label="Accent color"
      swatches={["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"]}
    />
  );
}
