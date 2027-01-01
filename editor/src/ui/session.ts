// La sesión con el servidor: qué versión del archivo tiene el editor, guardar los cambios y enterarse de los de fuera.
// Vale para la página y para la marca: cambian la ruta, el aviso y el tipo del documento.

export type SyncState = "saved" | "saving" | "conflict" | "invalid" | "offline";
export interface FileState<D> {
  name: string;
  hash: string;
  document: D | null;
  error?: string;
}

export interface SessionOptions<D, F extends FileState<D>> {
  /** Dónde se lee y se guarda. */
  path: string;
  /** El aviso del servidor cuando el archivo cambia. */
  event: string;
  /** El archivo cambió fuera: hay que enseñar esta versión. Si se rechaza, el estado pasa a `invalid`. */
  onFile: (file: F & { document: D }) => Promise<unknown>;
  onState: (state: SyncState, message?: string) => void;
  /** Lo que contestó el servidor al guardar. */
  onSaved?: (reply: Partial<F>) => void;
}

const DELAY = 300;

export function createSession<D, F extends FileState<D> = FileState<D>>({ path, event, onFile, onState, onSaved }: SessionOptions<D, F>) {
  let hash: string | null = null;
  let pending: D | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy = false;
  let conflict = false;
  let stale = false;

  const get = async (): Promise<F> => (await fetch(path)).json();

  async function adopt(file: F) {
    if (!file.document) return onState("invalid", file.error);
    try {
      await onFile(file as F & { document: D });
      // Si la persona cambió algo mientras cargaba, se conserva la huella vieja: al guardar habrá choque y se pregunta.
      if (!pending) hash = file.hash;
      onState("saved");
    } catch (error) {
      onState("invalid", (error as Error).message);
    }
  }

  /** Trae el archivo si cambió. Con algo por guardar no hace nada: al guardar se verá el conflicto. */
  async function pull() {
    if (busy) {
      stale = true;
      return;
    }
    if (pending || conflict) return;
    busy = true;
    try {
      const file = await get();
      // Mientras llegaba, la persona pudo editar: gana su cambio y el servidor dirá si choca.
      if (!pending && file.hash !== hash) await adopt(file);
      else if (!pending) onState("saved");
    } catch {
      onState("offline");
    }
    settle();
  }

  async function push() {
    if (busy || !pending || conflict) return;
    busy = true;
    const document = pending;
    onState("saving");
    try {
      const response = await fetch(path, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ document, base: hash }),
      });
      const result = (await response.json()) as Partial<F> & { message?: string };
      if (response.ok) {
        hash = result.hash ?? null;
        onSaved?.(result);
        if (pending === document) pending = null;
        if (!pending) onState("saved");
      } else if (response.status === 409) {
        conflict = true;
        onState("conflict");
      } else onState("invalid", result.message);
      // Rechazado por otra causa: queda pendiente y se reintenta con el siguiente cambio.
      if (!response.ok) {
        busy = false;
        return;
      }
    } catch {
      onState("offline");
      busy = false;
      return;
    }
    settle();
  }

  function settle() {
    busy = false;
    if (pending) void push();
    else if (stale) {
      stale = false;
      void pull();
    }
  }

  const events = new EventSource("/api/events");
  events.addEventListener(event, () => void pull());
  // También al reconectar: lo que quedó por guardar, o lo que cambió mientras tanto.
  events.addEventListener("open", () => void (pending ? push() : pull()));
  events.addEventListener("error", () => onState("offline"));

  return {
    save(document: D) {
      pending = document;
      clearTimeout(timer);
      timer = setTimeout(push, DELAY);
    },
    /** Guarda ya, sin esperar a que se deje de cambiar. */
    flush() {
      clearTimeout(timer);
      void push();
    },
    get dirty() {
      return pending !== null;
    },
    /** Sale del conflicto: con lo del archivo o escribiendo encima lo del editor. */
    async resolve(keep: "file" | "mine") {
      try {
        const file = await get();
        if (keep === "file") {
          pending = null;
          conflict = false;
          await adopt(file);
        } else {
          hash = file.hash;
          conflict = false;
          await push();
        }
      } catch {
        onState("offline");
      }
    },
    close() {
      clearTimeout(timer);
      events.close();
    },
  };
}
