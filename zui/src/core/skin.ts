/**
 * Una capa que se monta en <body> no hereda el estilo visual (`data-skin`) de la zona que la abre: se le copia. Si ya
 * trae uno propio, se respeta.
 */
export function inheritSkin(layer: Element, from: Element | null | undefined): void {
  const skin = from?.closest("[data-skin]");
  if (!skin || layer.hasAttribute("data-skin") || skin.contains(layer)) return;
  layer.setAttribute("data-skin", skin.getAttribute("data-skin") ?? "");
}
