/** El marcado sin los ids que cada vía pone a su manera, con los atributos en orden y los iconos por su nombre. */
export const canonical = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const walk = (node: Node): string => {
    if (node.nodeType === 3) return node.textContent ?? "";
    if (node.nodeType !== 1) return "";
    const e = node as Element;
    const icon = e.localName === "z-icon" || e.getAttribute("data-icon");
    if (icon) return `<icon ${e.getAttribute("name") ?? icon} ${e.getAttribute("size") ?? e.getAttribute("width")}>`;
    const attrs = [...e.attributes]
      .filter((a) => !/^(id|for|popovertarget|aria-(controls|labelledby|describedby)|data-reactroot)$/i.test(a.name))
      .map((a) => `${a.name.toLowerCase()}=${a.name === "style" ? a.value.replace(/\s|;$/g, "") : a.value}`)
      .sort();
    return `<${e.localName} ${attrs.join(" ")}>${[...e.childNodes].map(walk).join("")}</>`;
  };
  return [...host.childNodes].map(walk).join("");
};
