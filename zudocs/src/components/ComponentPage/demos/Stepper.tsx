import { Stepper } from "@zuccadev-labs/zuix-zui";

export default function StepperDemo() {
  return (
    <Stepper current={1} steps={[{ label: "Account", description: "Email and password" }, { label: "Profile" }, { label: "Confirm" }]} />
  );
}
