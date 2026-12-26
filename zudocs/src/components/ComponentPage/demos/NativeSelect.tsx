import { NativeSelect } from "@zuccadev-labs/zuix-zui";

export default function NativeSelectDemo() {
  return (
    <NativeSelect
      aria-label="Region"
      placeholder="Choose a region"
      defaultValue=""
      options={[
        { value: "eu", label: "Europe" },
        { value: "us", label: "United States" },
      ]}
    />
  );
}
