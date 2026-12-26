import { Combobox } from "@zuccadev-labs/zuix-zui";

export default function ComboboxDemo() {
  return (
    <Combobox
      aria-label="Country"
      placeholder="Search a country"
      clearable
      options={[
        { value: "ar", label: "Argentina" },
        { value: "br", label: "Brazil" },
        { value: "cl", label: "Chile" },
        { value: "mx", label: "Mexico" },
        { value: "es", label: "Spain" },
        { value: "uy", label: "Uruguay" },
      ]}
    />
  );
}
