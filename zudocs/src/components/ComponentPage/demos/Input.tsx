import { Field, Input } from "@zuccadev-labs/zuix-zui";

export default function InputDemo() {
  return (
    <Field label="Project name" hint="Shown in the sidebar." required>
      <Input placeholder="My project" />
    </Field>
  );
}
