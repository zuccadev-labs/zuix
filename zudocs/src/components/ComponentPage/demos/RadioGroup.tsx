import { Radio, RadioGroup } from "@zuccadev-labs/zuix-zui";

export default function RadioGroupDemo() {
  return (
    <RadioGroup aria-label="Plan" defaultValue="team">
      <Radio value="solo">Solo</Radio>
      <Radio value="team" description="Up to 10 members.">
        Team
      </Radio>
      <Radio value="org" disabled>
        Organization
      </Radio>
    </RadioGroup>
  );
}
