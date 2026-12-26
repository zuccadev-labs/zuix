import { ColorPicker } from "@zuccadev-labs/zuix-zui";

export default function ColorPickerDemo() {
  return (
    <ColorPicker
      defaultValue="#3b82f6"
      swatches={["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#64748b", "#0f172a"]}
    />
  );
}
