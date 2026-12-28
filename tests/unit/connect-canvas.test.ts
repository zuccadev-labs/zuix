import assert from "node:assert/strict";
import { it } from "node:test";
import { connectCanvas } from "../../zui/src/editor/index.ts";

// Hace de lienzo que tarda en cargar: los saludos se le acumulan, los contesta seguidos y se queda con el último canal.
it("connectCanvas: con varios saludos acumulados, habla por el canal con el que se queda el lienzo", async () => {
  const waiting: MessagePort[] = [];
  const envelope = (type: string, payload: unknown, replyTo?: number) => ({ protocol: "zuix-editor", version: 1, type, payload, replyTo });
  let port: MessagePort | undefined;
  const hello = (next: MessagePort) => {
    port?.close();
    port = next;
    port.onmessage = (event) => port?.postMessage(envelope("themed", { brand: null, theme: "dark", tokens: [] }, event.data.id));
    port.postMessage(envelope("ready", { zuix: "", protocolVersion: 1, documentSchemaVersion: 1, catalogSchemaVersion: 1 }));
  };
  const contentWindow = {
    postMessage: (_data: unknown, _origin: string, [next]: [MessagePort]) => {
      waiting.push(next);
      if (waiting.length === 3) for (const each of waiting) hello(each);
    },
  };
  const connection = await connectCanvas({ contentWindow } as unknown as HTMLIFrameElement, { origin: "null", timeout: 3000 });
  const late = new Promise((_, reject) => setTimeout(() => reject(new Error("la petición se perdió")), 1000).unref());
  const reply = (await Promise.race([connection.request("theme", {}), late])) as { type: string };
  assert.equal(reply.type, "themed");
  connection.close();
  port?.close();
});
