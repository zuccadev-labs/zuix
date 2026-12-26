import { Select } from "@zuccadev-labs/zuix-zui";

export default function SelectDemo() {
  return (
    <Select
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
