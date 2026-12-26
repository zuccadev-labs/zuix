import useBaseUrl from "@docusaurus/useBaseUrl";
import { Breadcrumb } from "@zuccadev-labs/zuix-zui";

export default function BreadcrumbDemo() {
  const home = useBaseUrl("/");
  const here = useBaseUrl("/components");
  return <Breadcrumb items={[{ label: "Home", href: home }, { label: "Projects", href: here }, { label: "Website redesign" }]} />;
}
