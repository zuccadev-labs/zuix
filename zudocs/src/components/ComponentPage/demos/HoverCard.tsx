import useBaseUrl from "@docusaurus/useBaseUrl";
import { Avatar, HoverCard, Link } from "@zuccadev-labs/zuix-zui";

export default function HoverCardDemo() {
  const home = useBaseUrl("/");
  return (
    <p>
      Reviewed by{" "}
      <HoverCard arrow trigger={<Link href={home}>@ana</Link>}>
        <span className="zd-demo-card">
          <Avatar name="Ana Ruiz" size="md" />
          <strong>Ana Ruiz</strong>
          <span>Design systems · Madrid</span>
        </span>
      </HoverCard>{" "}
      yesterday.
    </p>
  );
}
