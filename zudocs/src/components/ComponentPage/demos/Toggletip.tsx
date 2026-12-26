import { Toggletip } from "@zuccadev-labs/zuix-zui";

export default function ToggletipDemo() {
  return (
    <span className="zd-demo-inline">
      Shipping
      <Toggletip label="More about shipping">Free on orders over $50. Orders placed before 2pm ship the same day.</Toggletip>
    </span>
  );
}
