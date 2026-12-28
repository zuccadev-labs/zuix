---
description: "Cómo montar el hilo de un ticket de soporte con MessageList, Composer y ChatHeader, con React y sin framework."
tipo: guia
---

# Cómo montar el hilo de un ticket de soporte

Un ticket de soporte es una conversación con más gente de la habitual: el cliente, quien lo atiende, a veces otro
agente, y los avisos del propio sistema (asignado a, estado cambiado). En zui no hay un componente de ticket: se
monta con las piezas de chat que ya existen, `MessageList`, `Composer` y `ChatHeader`, y esta guía cuenta cómo y
hasta dónde llegan.

## Requisitos

- `@zuccadev-labs/zuix-zui` y sus estilos cargados ([Empezar](./README.md#empezar)). Sin React, la familia de chat
  del modo DOM: `@zuccadev-labs/zuix-zui/dom/core` y `@zuccadev-labs/zuix-zui/dom/chat`
  ([Elegir entrada](./06-frameworks.md#elegir-entrada-todo-o-por-familias)).
- Un contenedor con alto. `MessageList` ocupa el alto de su padre y desplaza dentro; sin alto, crece con los
  mensajes y quien desplaza es la página.
- El hilo ya cargado de tu API como una lista de `ChatMessage`.

## Pasos

1. **Pasa los mensajes al formato de `ChatMessage`.** Cada entrada del ticket es un mensaje con `id`, `authorId`,
   `author` (`{ name, avatar? }`), `createdAt` (ISO con zona o milisegundos) y `text`. Los adjuntos van en
   `attachments` y los avisos del sistema llevan `kind: "system"`:

   | Entrada del ticket | Como `ChatMessage` |
   |---|---|
   | Mensaje del cliente | `{ id, authorId: "cust-ana", author: { name: "Ana López" }, createdAt, text }` |
   | Respuesta de quien atiende | La misma forma, con su `authorId` y `status` (`sending`, `sent`, `delivered`, `read`, `failed`) |
   | Archivo adjunto | `attachments: [{ kind: "file", name, size?, href?, type?, progress? }]`; una captura, `{ kind: "image", src, alt? }` |
   | Asignación, cambio de estado | `{ id, authorId: "system", kind: "system", createdAt, text: "Ticket assigned to Marta Ruiz" }` |
   | Nota interna | No hay tipo propio: ver [Notas internas](#notas-internas) |

2. **Pinta la lista con quien está mirando como `currentUserId`.** Sus mensajes van al final de la línea, con estado
   de entrega; los demás, al principio. Con `group`, cada grupo de otra persona lleva su nombre y su avatar: en un
   ticket hace falta, porque al otro lado no hay una sola persona.
3. **Recorta la barra de acciones.** Por defecto cada mensaje ofrece reaccionar, responder, reenviar, copiar, editar
   y borrar. En un ticket lo habitual es `actions={["copy"]}`, o `false` para quitar la barra.
4. **Pon el redactor debajo con `sendOn="mod-enter"`.** Intro salta de línea y Ctrl+Intro (Cmd+Intro en macOS)
   envía. Las respuestas de soporte son largas y se escriben en párrafos: con Intro para enviar, un párrafo a medias
   se va al cliente. El botón de enviar sigue ahí.
5. **Une lista y redactor con `composer`.** Escape en la lista devuelve el foco al campo cuyo `id` le pasas.
6. **Escucha enviar, reintentar y cargar anteriores.** Al enviar, añade el mensaje con `status: "sending"` y,
   cuando tu API responda, sustitúyelo por el guardado o márcalo `failed`. Un mensaje `failed` muestra «Retry» y
   ese botón llama a `onRetry` (`z:retry` sin React) con su `id`. Al llegar arriba, la lista llama a `onLoadOlder`
   (`z:loadolder`): pon `loadingOlder`, antepón los anteriores y deja `hasOlder` en `false` cuando no haya más. La
   lista conserva el mensaje que tenías delante, sin saltos. Si los mensajes no llenan la lista, ya está arriba al
   pintarse y pide los anteriores en ese momento, una vez.

## Con React

```tsx
"use client";
import { useRef, useState } from "react";
import { ChatHeader, Composer, MessageList, type ChatMessage, type ComposerSend } from "@zuccadev-labs/zuix-zui";

const ME = "agent-marta";

export interface TicketApi {
  /** Messages before `beforeId`, oldest first. */
  older(beforeId: string): Promise<{ messages: ChatMessage[]; hasMore: boolean }>;
  /** Stores the reply and returns it as the server keeps it (with `status: "sent"`). */
  post(draft: { text: string; files: File[] }): Promise<ChatMessage>;
}

export function TicketThread({ api, initial }: { api: TicketApi; initial: ChatMessage[] }) {
  const [messages, setMessages] = useState(initial);
  const [hasOlder, setHasOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const drafts = useRef(new Map<string, { text: string; files: File[] }>());

  const patch = (id: string, next: Partial<ChatMessage>) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...next } : m)));

  async function deliver(id: string) {
    const draft = drafts.current.get(id);
    if (!draft) return;
    patch(id, { status: "sending" });
    try {
      const saved = await api.post(draft);
      drafts.current.delete(id);
      setMessages((all) => all.map((m) => (m.id === id ? saved : m)));
    } catch {
      patch(id, { status: "failed" });
    }
  }

  function send({ text, attachments }: ComposerSend) {
    const id = `local-${crypto.randomUUID()}`;
    const files = attachments.flatMap((a) => (a.file ? [a.file] : []));
    drafts.current.set(id, { text, files });
    setMessages((all) => [
      ...all,
      {
        id,
        authorId: ME,
        createdAt: Date.now(),
        text: text || undefined,
        attachments: files.map((f) => ({ kind: "file", name: f.name, size: f.size, type: f.type })),
        status: "sending",
      },
    ]);
    void deliver(id);
  }

  async function loadOlder() {
    const first = messages[0];
    if (loadingOlder || !first) return;
    setLoadingOlder(true);
    try {
      const page = await api.older(first.id);
      setMessages((all) => [...page.messages, ...all]);
      setHasOlder(page.hasMore);
    } finally {
      setLoadingOlder(false);
    }
  }

  return (
    <section className="ticket-thread" aria-labelledby="ticket-4532-title">
      <ChatHeader title="#4532 · CSV export fails" titleId="ticket-4532-title" avatarName="Ana López" status="In progress · Marta Ruiz" />
      <MessageList
        messages={messages}
        currentUserId={ME}
        group
        timeZone="Europe/Madrid"
        locale="en-GB"
        hasOlder={hasOlder}
        loadingOlder={loadingOlder}
        actions={["copy"]}
        label="Ticket #4532 conversation"
        composer="ticket-reply"
        onLoadOlder={loadOlder}
        onRetry={({ id }) => void deliver(id)}
      />
      <Composer id="ticket-reply" sendOn="mod-enter" placeholder="Reply to the customer" onSend={send} />
    </section>
  );
}
```

El alto lo pone la aplicación. Con una columna flexible basta:

```css
.ticket-thread {
  display: flex;
  flex-direction: column;
  block-size: 100%;
}
.ticket-thread > .z-message-list {
  flex: 1;
  min-block-size: 0;
}
```

## Sin framework

El mismo hilo en HTML. `ChatHeader` es solo marcado; `MessageList` y `Composer` son piezas del modo DOM que se
pintan desde sus `data-*` y su `<script type="application/json" data-props>`.

```html
<section class="ticket-thread" id="ticket-4532" aria-labelledby="ticket-4532-title">
  <header class="z-chat-header">
    <span class="z-chat-header__identity">
      <span class="z-avatar" data-size="md" data-shape="circle" role="img" aria-label="Ana López">
        <span class="z-avatar__initials" aria-hidden="true">AL</span>
      </span>
      <span class="z-chat-header__titles">
        <h2 class="z-chat-header__title" id="ticket-4532-title">#4532 · CSV export fails</h2>
        <span class="z-chat-header__status">In progress · Marta Ruiz</span>
      </span>
    </span>
  </header>
  <div class="z-message-list" data-current-user="agent-marta" data-group data-time-zone="Europe/Madrid" data-locale="en-GB" data-has-older data-actions="copy" data-label="Ticket #4532 conversation" data-composer="ticket-reply">
    <script type="application/json" data-props>{"messages": [
      {"id": "t1", "authorId": "cust-ana", "author": {"name": "Ana López"}, "createdAt": "2026-12-14T09:12:00Z", "text": "The CSV export fails with a 500 error since yesterday."},
      {"id": "t2", "authorId": "cust-ana", "author": {"name": "Ana López"}, "createdAt": "2026-12-14T09:13:00Z", "attachments": [{"kind": "file", "name": "export-error.log", "size": 18432, "href": "https://example.com/files/export-error.log"}]},
      {"id": "s1", "authorId": "system", "kind": "system", "createdAt": "2026-12-14T09:20:00Z", "text": "Ticket assigned to Marta Ruiz"},
      {"id": "n1", "authorId": "system", "kind": "system", "createdAt": "2026-12-14T09:21:00Z", "text": "Internal note · Marta Ruiz: same stack trace as ticket #4521."},
      {"id": "t3", "authorId": "agent-marta", "author": {"name": "Marta Ruiz"}, "createdAt": "2026-12-14T09:25:00Z", "text": "Thanks, Ana. I can reproduce it and I'm on it.", "status": "read"},
      {"id": "s2", "authorId": "system", "kind": "system", "createdAt": "2026-12-14T09:26:00Z", "text": "Status changed from Open to In progress"},
      {"id": "t4", "authorId": "cust-ana", "author": {"name": "Ana López"}, "createdAt": "2026-12-14T10:02:00Z", "text": "Great, thank you."},
      {"id": "t5", "authorId": "agent-marta", "author": {"name": "Marta Ruiz"}, "createdAt": "2026-12-14T10:40:00Z", "text": "A fix is deployed. Could you try again?", "status": "delivered"}
    ]}</script>
  </div>
  <div class="z-composer" id="ticket-reply" data-send-on="mod-enter" data-placeholder="Reply to the customer"></div>
</section>
```

```js
import { init } from "@zuccadev-labs/zuix-zui/dom/core";
import { chatModule, setWidgetProps } from "@zuccadev-labs/zuix-zui/dom/chat";

init(chatModule);

const list = document.querySelector("#ticket-4532 .z-message-list");
const composer = document.getElementById("ticket-reply");
let messages = JSON.parse(list.querySelector("script[data-props]").textContent).messages;
const drafts = new Map();

function show(next) {
  messages = next;
  setWidgetProps(list, { messages });
}

async function deliver(id) {
  const draft = drafts.get(id);
  if (!draft) return;
  show(messages.map((m) => (m.id === id ? { ...m, status: "sending" } : m)));
  try {
    const saved = await api.post(draft); // your API: returns the stored message
    drafts.delete(id);
    show(messages.map((m) => (m.id === id ? saved : m)));
  } catch {
    show(messages.map((m) => (m.id === id ? { ...m, status: "failed" } : m)));
  }
}

composer.addEventListener("z:send", ({ detail }) => {
  const id = `local-${crypto.randomUUID()}`;
  const files = detail.attachments.flatMap((a) => (a.file ? [a.file] : []));
  drafts.set(id, { text: detail.text, files });
  const attachments = files.map((f) => ({ kind: "file", name: f.name, size: f.size, type: f.type }));
  show([...messages, { id, authorId: "agent-marta", createdAt: Date.now(), text: detail.text || undefined, attachments, status: "sending" }]);
  deliver(id);
});

list.addEventListener("z:retry", ({ detail }) => deliver(detail.id));

list.addEventListener("z:loadolder", async () => {
  setWidgetProps(list, { loadingOlder: true });
  const page = await api.older(messages[0].id); // { messages, hasMore }
  show([...page.messages, ...messages]);
  setWidgetProps(list, { loadingOlder: false, hasOlder: page.hasMore });
});
```

`setWidgetProps` manda sobre los `data-*` y el JSON del marcado: `hasOlder: false` quita el botón de cargar
anteriores aunque el elemento siga con `data-has-older`. Un mensaje que llega por WebSocket o por sondeo se añade
igual, con `show([...messages, nuevo])`.

## Variantes

### Fecha, hora y agrupación

La lista corta por día civil en `timeZone` y pone un separador por día, con «Today», «Yesterday», el día de la
semana o la fecha según lo lejos que quede; la hora de cada mensaje sale en `locale`, con `hourCycle` si quieres
fijar 12 o 24 horas. Sin `timeZone`, la del navegador: en un panel de soporte conviene pasar la del agente para que
lo que ve coincida con lo que anota.

Dos mensajes seguidos del mismo autor con menos de cinco minutos entre ellos forman un grupo: un solo nombre, un
solo avatar y la cola en la última burbuja. `groupWithin` cambia la ventana en milisegundos. Un aviso del sistema y
un cambio de día cortan el grupo.

### Adjuntos

Los archivos (`kind: "file"`) salen como una fila con nombre y tamaño, y con enlace si llevan `href`. Mientras se
suben, `progress` entre 0 y 1 dibuja una barra; a partir de 1 desaparece. Las capturas (`kind: "image"`) salen como
imagen, hasta cuatro en mosaico, y su clic llama a `onOpenMedia` (`z:openmedia`) con el índice.

El `Composer` no sube nada: entrega los `File` elegidos, pegados o soltados en `attachments` de `onSend` y en
`onAttach`. La subida, el tamaño máximo y los tipos admitidos que imponga tu servidor son de la aplicación; `accept`
y `maxFiles` solo filtran en el navegador.

### Estado de entrega

El estado solo se dibuja en los mensajes propios: reloj mientras `sending`, una marca en `sent`, dos en `delivered`
y `read`, y aviso con «Retry» en `failed`. Si los estados te llegan desordenados (el acuse de lectura antes que el de
entrega), `mergeDelivery` se queda con el más avanzado.

### Notas internas

`ChatMessage` no tiene tono ni tipo de nota interna. Con lo que hay, la forma más clara es un aviso del sistema con
el autor dentro del texto:

```json
{ "id": "n1", "authorId": "system", "kind": "system", "createdAt": "2026-12-14T09:21:00Z", "text": "Internal note · Marta Ruiz: same stack trace as ticket #4521." }
```

Se ve centrada y sin burbuja, separada de la conversación con el cliente, y el lector de pantalla la lee con su
prefijo. A cambio, no lleva avatar ni color propio, no admite adjuntos ni enlaces y la lista no la anuncia al
llegar. Que una nota no salga nunca hacia el cliente lo garantiza tu servidor, no la lista.

Para escribirlas, un `SegmentedControl` encima del `Composer` con «Reply» e «Internal note» basta: según lo elegido,
cambia `placeholder` y `labels.field`, y en `onSend` decide a qué endpoint va el texto.

### Un panel con la lista de tickets

`ChatLayout` de zout monta la lista de conversaciones, la conversación y un panel de detalles, y en pantalla estrecha
los apila. Con `ConversationList` como lista de tickets abiertos y los datos del ticket (cliente, prioridad,
etiquetas) en `details`, sirve de consola ([Zout](./04-zout.md)).

### De derecha a izquierda

Con `dir="rtl"` en `<html>` o en un contenedor, los mensajes propios pasan a la izquierda y los de los demás a la
derecha, el avatar se queda al inicio y la hora al final del texto. El texto de cada mensaje lleva `dir="auto"`: un
mensaje en hebreo o árabe dentro de una interfaz en inglés, o al revés, se ordena bien solo. Los textos de las
piezas («Retry», «Jump to latest») salen del idioma activo o de `labels` ([Idiomas](./14-idiomas.md)).

## Accesibilidad

- La lista es una región con nombre (`label`; «Messages» si no lo pasas) y dentro una lista ordenada de `article`.
  Cada mensaje se nombra con su autor y se describe con la hora, «edited» y el estado de entrega en texto. Los
  días son encabezados `h3`, así que el lector de pantalla salta por fechas.
- Por defecto la lista **no** es una región viva: si lo fuera, leería tus propios mensajes, cada edición y el
  historial que se antepone. Lo nuevo de otros se anuncia por el anunciador central, corto («Ana López: Great,
  thank you») y agrupado («3 new messages from Ana López»). Con `announce="log"` (`data-announce="log"`) la lista
  pasa a `role="log"` con `aria-live="polite"` y deja de usar el anunciador, para quien prefiera ese modelo;
  `announce="none"` no anuncia nada.
- Es una sola parada de Tab: ↑ y ↓ entre mensajes, Inicio y Fin, RePág y AvPág, Intro a las acciones del mensaje y
  Escape al redactor.
- El campo del `Composer` tiene etiqueta («Message»; en un ticket, mejor `labels.field` con algo como «Reply to the
  customer») y el botón de enviar no desaparece aunque el campo esté vacío: queda `aria-disabled` y conserva el foco.
- Pasa `label` con el número o el asunto del ticket: si hay dos hilos en pantalla, cada región se distingue por su
  nombre.

## Verificación

```bash
node tests/html/run.mjs "Hilo de ticket"
```

Ese caso pinta el HTML, el CSS y el script de esta guía (con una API de prueba) y comprueba la región con nombre,
los avisos del sistema, la carga de mensajes anteriores, que Intro no envía y Ctrl+Intro sí, el reintento de un envío
fallido y que con `announce: "log"` la lista tiene `role="log"`.

## Límites conocidos

| Lo que falta | Con lo que hay |
|---|---|
| Notas internas con estilo propio | Aviso del sistema con el autor en el texto ([Notas internas](#notas-internas)) |
| Modo nota en el redactor | `SegmentedControl` encima del `Composer` y otro endpoint en `onSend` |
| Lado por papel (cliente a un lado, todo el equipo al otro) | Solo `currentUserId` va al final; los demás agentes salen del lado del cliente, con su nombre |
| Avisos del sistema con icono, enlace o autor | Solo texto |
| Texto con formato (Markdown, HTML de un correo) | El texto se pinta como texto; los enlaces `http`, `https` y `mailto` se vuelven enlaces. Un correo entrante se convierte a texto antes |
| Leído por persona | `status` es uno por mensaje |
| Subida de archivos | El `Composer` entrega los `File`; subirlos y dar `progress` es de la aplicación |

## Lo que no he comprobado

El caso de prueba corre en Chromium, Firefox y WebKit sin cabeza. No he escuchado el hilo con NVDA, JAWS ni VoiceOver de verdad, y no
he medido el anuncio de llegada con `announce="log"` frente al del anunciador en un lector real.

## Relacionado

- [Zui · Chat y mensajería](./03-zui.md#chat-y-mensajería): las piezas de chat y sus props.
- [Frameworks](./06-frameworks.md): el modo DOM, `setWidgetProps` y las familias.
- [Accesibilidad](./09-accesibilidad.md): qué garantiza la suite y qué queda en la aplicación.
