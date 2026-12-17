/** One body-level container for floating menus. It carries the exempt marker so an open Sheet's modal lock does not make its menus inert. */
export function uiLayer(): HTMLElement | undefined {
  if (typeof document === "undefined") return undefined;
  let el = document.getElementById("ui-layer");
  if (!el) {
    el = document.createElement("div");
    el.id = "ui-layer";
    el.setAttribute("data-modal-exempt", "");
    document.body.appendChild(el);
  }
  return el;
}
