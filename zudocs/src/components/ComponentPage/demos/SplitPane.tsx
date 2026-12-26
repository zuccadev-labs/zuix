import { Pane, SplitPane } from "@zuccadev-labs/zuix-zout";

export default function SplitPaneDemo() {
  return (
    <div className="zd-split-demo">
      <SplitPane defaultSizes={[0.6, 0.4]}>
        <Pane header="Editor" focused>
          <div style={{ padding: "var(--z-space-3)" }}>export const answer = 42;</div>
        </Pane>
        <Pane header="Preview" focused={false}>
          <div style={{ padding: "var(--z-space-3)" }}>42</div>
        </Pane>
      </SplitPane>
    </div>
  );
}
