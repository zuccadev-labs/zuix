// Combobox: lo que comparten el binding de React y el modo DOM sin depender de ninguno. Textos por defecto, la lista
// de valores al marcar o desmarcar una opción con tope, y las etiquetas de los elegidos, que se recuerdan aunque la
// búsqueda (local o del servidor) cambie las opciones: una pieza no pasa a mostrar su identificador porque su opción
// ya no esté en la lista. Sin efectos al importar.

/** Textos por defecto del Combobox. `remove` lleva `{label}`, la etiqueta de la pieza. */
export const COMBOBOX_LABELS = {
  remove: "Remove {label}",
  clear: "Clear selection",
  toggle: "Show options",
  loading: "Loading",
  empty: "No results",
  error: "Couldn't load the options",
  retry: "Retry",
  loadingMore: "Loading more",
};
export type ComboboxLabels = typeof COMBOBOX_LABELS;

/** Lo mínimo de una opción para dar nombre a una pieza. */
export interface ComboboxChoice {
  value: string;
  label: string;
}

/**
 * Lista siguiente al elegir `value` con varias: si ya estaba se quita; si no, se añade al final, salvo que la lista
 * haya llegado a `max`. Devuelve la misma lista si no cambia.
 */
export function toggleValue(values: ReadonlyArray<string>, value: string, max = Number.POSITIVE_INFINITY): ReadonlyArray<string> {
  if (values.includes(value)) return values.filter((v) => v !== value);
  if (values.length >= max) return values;
  return [...values, value];
}

/**
 * Guarda en `known` las opciones de `options` cuyo valor está en `values`, y olvida las de valores que ya no están
 * elegidos. Modifica el mapa y lo devuelve.
 */
export function rememberChoices<T extends ComboboxChoice>(
  known: Map<string, T>,
  options: Iterable<T>,
  values: ReadonlyArray<string>,
): Map<string, T> {
  const wanted = new Set(values);
  for (const option of options) if (wanted.has(option.value)) known.set(option.value, option);
  for (const value of [...known.keys()]) if (!wanted.has(value)) known.delete(value);
  return known;
}

/**
 * Opción de cada valor elegido, en el orden de `values`: la primera fuente que la conoce (las opciones actuales, las
 * recordadas, las que da la aplicación). Un valor que ninguna conoce hace de etiqueta.
 */
export function resolveChoices<T extends ComboboxChoice>(
  values: ReadonlyArray<string>,
  ...sources: ReadonlyArray<Iterable<T> | ReadonlyMap<string, T> | undefined>
): Array<T | ComboboxChoice> {
  const lookups = sources.map((source) => {
    if (!source) return new Map<string, T>();
    if (source instanceof Map) return source as ReadonlyMap<string, T>;
    const map = new Map<string, T>();
    for (const option of source as Iterable<T>) if (!map.has(option.value)) map.set(option.value, option);
    return map;
  });
  return values.map((value) => {
    for (const lookup of lookups) {
      const hit = lookup.get(value);
      if (hit) return hit;
    }
    return { value, label: value };
  });
}
