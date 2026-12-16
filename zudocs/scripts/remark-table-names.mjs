// Nombre de cada tabla, en la compilación: el texto del encabezado de su sección y, si hay varias bajo el mismo, su
// número de orden. El componente `table` del tema (src/theme/MDXComponents.tsx) lo usa para nombrar la región que
// envuelve la tabla. Así cada región tiene un nombre distinto ya en el HTML del servidor, sin esperar a la hidratación.
const textOf = (node) => (node.type === "text" || node.type === "inlineCode" ? node.value : (node.children ?? []).map(textOf).join(""));

export default function remarkTableNames() {
  return (tree) => {
    let heading = "";
    const seen = new Map();
    const walk = (node) => {
      if (node.type === "heading") heading = textOf(node).replace(/\s+/g, " ").trim();
      if (node.type === "table") {
        const index = (seen.get(heading) ?? 0) + 1;
        seen.set(heading, index);
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, "data-heading": heading, "data-index": index } };
      }
      for (const child of node.children ?? []) walk(child);
    };
    walk(tree);
  };
}
