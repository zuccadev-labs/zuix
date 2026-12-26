import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { Swap, Toggle } from "@zuccadev-labs/zuix-zui";

export default function SwapDemo() {
  return (
    <>
      <Toggle label="Dark mode">
        <Swap effect="rotate" off={<Icon name="sun" />} on={<Icon name="moon" />} />
      </Toggle>
      <Toggle label="Menu" variant="ghost">
        <Swap effect="scale" off={<Icon name="bars-3" />} on={<Icon name="x-mark" />} />
      </Toggle>
      <Toggle label="Favourite" variant="ghost">
        <Swap effect="flip" off={<Icon name="heart" />} on={<Icon name="heart" variant="solid" />} />
      </Toggle>
      <Toggle label="Play">
        <Swap effect="fade" off={<Icon name="play" />} on={<Icon name="pause" />} />
      </Toggle>
    </>
  );
}
